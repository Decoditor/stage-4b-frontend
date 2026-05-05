import axios from "axios";

// Use environment variable for API URL
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Add token to requests if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("whisperbox_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Handle response errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("whisperbox_token");
      localStorage.removeItem("whisperbox_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

// Auth endpoints
export const register = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const login = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

// User endpoints
export const getUserPublicKey = async (userId) => {
  const response = await api.get(`/users/${userId}/public-key`);
  return response.data;
};

export const searchUsers = async (query) => {
  const response = await api.get(
    `/users/search?q=${encodeURIComponent(query)}`,
  );
  return response.data;
};

// Message endpoints
export const sendMessage = async (toUserId, encryptedContent) => {
  const response = await api.post("/messages", { toUserId, encryptedContent });
  return response.data;
};

export const getMessages = async () => {
  const response = await api.get("/messages");
  return response.data;
};

export default api;
