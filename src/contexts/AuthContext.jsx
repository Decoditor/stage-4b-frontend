/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useContext, useEffect } from "react";
import { login as apiLogin, register as apiRegister } from "../services/api";
import {
  generateRSAKeyPair,
  exportPublicKey,
  encryptPrivateKeyWithPassword,
  decryptPrivateKeyWithPassword,
  getEncryptedPrivateKey,
  storeEncryptedPrivateKey,
  //   importPrivateKey,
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
      const token = localStorage.getItem("whisperbox_token");
      const storedUser = localStorage.getItem("whisperbox_user");

      if (token && storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);

        const encryptedKey = getEncryptedPrivateKey(userData.id);
        if (encryptedKey) {
          setPrivateKey(null);
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const register = async (username, password) => {
    try {
      const keyPair = await generateRSAKeyPair();
      const publicKeyJwk = await exportPublicKey(keyPair.publicKey);
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const response = await apiRegister({
        id: userId,
        username,
        password,
        publicKey: publicKeyJwk,
      });

      const privateKeyJwk = await window.crypto.subtle.exportKey(
        "jwk",
        keyPair.privateKey,
      );
      const encryptedPrivateKey = await encryptPrivateKeyWithPassword(
        privateKeyJwk,
        password,
      );

      storeEncryptedPrivateKey(userId, encryptedPrivateKey);

      localStorage.setItem("whisperbox_token", response.token);
      localStorage.setItem("whisperbox_user", JSON.stringify(response.user));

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
      const response = await apiLogin({ username, password });
      const userData = response.user;

      const encryptedKey = getEncryptedPrivateKey(userData.id);
      if (!encryptedKey) {
        throw new Error(
          "No encrypted key found. Did you register on this device?",
        );
      }

      const decryptedPrivateKey = await decryptPrivateKeyWithPassword(
        encryptedKey,
        password,
      );

      localStorage.setItem("whisperbox_token", response.token);
      localStorage.setItem("whisperbox_user", JSON.stringify(userData));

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

  const logout = () => {
    localStorage.removeItem("whisperbox_token");
    localStorage.removeItem("whisperbox_user");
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
