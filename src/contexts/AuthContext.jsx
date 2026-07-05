/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useContext, useEffect } from "react";
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
} from "../services/api";
import {
  generateRSAKeyPair,
  exportPublicKey,
  encryptPrivateKeyWithPassword,
  decryptPrivateKeyWithPassword,
  getEncryptedPrivateKey,
  storeEncryptedPrivateKey,
} from "../utils/crypto";

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [privateKey, setPrivateKey] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = localStorage.getItem("access_token");
      const refreshToken = localStorage.getItem("refresh_token");
      const storedUser = localStorage.getItem("user");

      if (accessToken && refreshToken && storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);

        const encryptedKey = getEncryptedPrivateKey(userData.id);
        if (encryptedKey) {
          // Private key needs to be decrypted with password on login
          setPrivateKey(null);
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const register = async (username, password, displayName = username) => {
    try {
      console.log("Starting registration for:", username);

      // Generate RSA key pair
      const keyPair = await generateRSAKeyPair();
      console.log("Key pair generated");

      // Export public key as base64 (SPKI format)
      const publicKeyBase64 = await exportPublicKey(keyPair.publicKey);
      console.log("Public key exported");

      // Encrypt private key with password (using AES-KW)
      // This function generates its own salt internally
      console.log("Encrypting private key...");
      const encryptedPrivateKey = await encryptPrivateKeyWithPassword(
        keyPair.privateKey,
        password,
      );
      console.log("Private key encrypted");

      // Register with the API
      const response = await apiRegister({
        username: username.toLowerCase(),
        display_name: displayName,
        password: password,
        public_key: publicKeyBase64,
        wrapped_private_key: encryptedPrivateKey.wrappedKey,
        pbkdf2_salt: encryptedPrivateKey.salt, // Use the salt from encryption result
      });

      console.log("API registration response:", response);

      // Store tokens and user info
      localStorage.setItem("access_token", response.access_token);
      localStorage.setItem("refresh_token", response.refresh_token);
      localStorage.setItem("user", JSON.stringify(response.user));

      // Store encrypted private key locally
      storeEncryptedPrivateKey(response.user.id, {
        salt: response.user.pbkdf2_salt,
        wrappedKey: response.user.wrapped_private_key,
      });

      setUser(response.user);
      setPrivateKey(keyPair.privateKey);

      return { success: true };
    } catch (error) {
      console.error("Registration failed:", error);
      return {
        success: false,
        error: error.response?.data?.error || error.message,
      };
    }
  };

  const login = async (username, password) => {
    try {
      console.log("Starting login for:", username);

      // Login to get user info and wrapped private key
      const response = await apiLogin({
        username: username.toLowerCase(),
        password,
      });
      const userData = response.user;

      console.log("Login successful, user data received");

      // Get encrypted private key from server response
      const encryptedKey = {
        salt: userData.pbkdf2_salt,
        wrappedKey: userData.wrapped_private_key,
      };

      // Decrypt private key with password
      console.log("Decrypting private key...");
      const decryptedPrivateKey = await decryptPrivateKeyWithPassword(
        encryptedKey,
        password,
      );
      console.log("Private key decrypted");

      // Store tokens and user info
      localStorage.setItem("access_token", response.access_token);
      localStorage.setItem("refresh_token", response.refresh_token);
      localStorage.setItem("user", JSON.stringify(userData));

      // Store encrypted private key locally
      storeEncryptedPrivateKey(userData.id, encryptedKey);

      setUser(userData);
      setPrivateKey(decryptedPrivateKey);

      return { success: true };
    } catch (error) {
      console.error("Login failed:", error);
      return {
        success: false,
        error: error.response?.data?.error || error.message,
      };
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem("refresh_token");
    if (refreshToken) {
      try {
        await apiLogout(refreshToken);
      } catch (error) {
        console.error("Logout API error:", error);
      }
    }

    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");

    // Clear encrypted private key
    if (user) {
      localStorage.removeItem(`whisperbox_${user.id}_private_key`);
    }

    setUser(null);
    setPrivateKey(null);
  };

  const value = {
    user,
    privateKey,
    loading,
    register,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
