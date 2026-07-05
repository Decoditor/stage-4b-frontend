// src/services/api.js
import axios from "axios";

// Use the provided API URL
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://whisperbox.koyeb.app";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem("refresh_token");
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          });

          const { access_token } = response.data;
          localStorage.setItem("access_token", access_token);

          originalRequest.headers.Authorization = `Bearer ${access_token}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, redirect to login
          localStorage.clear();
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);

// Auth endpoints
export const register = async (userData) => {
  console.log("Sending to API:", {
    username: userData.username,
    display_name: userData.display_name,
    password: userData.password,
    public_key_length: userData.public_key?.length,
    public_key_start: userData.public_key?.substring(0, 50),
    wrapped_private_key_length: userData.wrapped_private_key?.length,
    pbkdf2_salt_length: userData.pbkdf2_salt?.length,
  });
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const login = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

export const refreshToken = async (refreshToken) => {
  const response = await api.post("/auth/refresh", {
    refresh_token: refreshToken,
  });
  return response.data;
};

export const logout = async (refreshToken) => {
  const response = await api.post("/auth/logout", {
    refresh_token: refreshToken,
  });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

// User endpoints
export const searchUsers = async (query) => {
  const response = await api.get(
    `/users/search?q=${encodeURIComponent(query)}`,
  );
  return response.data;
};

export const getUserPublicKey = async (userId) => {
  const response = await api.get(`/users/${userId}/public-key`);
  return response.data;
};

// Message endpoints
export const getConversations = async () => {
  const response = await api.get("/conversations");
  return response.data;
};

export const getMessages = async (userId, limit = 50, before = null) => {
  let url = `/conversations/${userId}/messages?limit=${limit}`;
  if (before) {
    url += `&before=${before}`;
  }
  const response = await api.get(url);
  return response.data;
};

export const sendMessage = async (toUserId, payload) => {
  const response = await api.post("/messages", {
    to: toUserId,
    payload,
  });
  return response.data;
};

export default api;
