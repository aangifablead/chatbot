import axios from 'axios';
import { decryptData, encryptData } from './utility/apiService';

const API = axios.create({ 
  baseURL: 'http://localhost:5000/api',
  timeout: 10000 
});

// Request Interceptor
API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Encrypt the request body if it exists and is not FormData (like for file uploads)
  if (config.data && !(config.data instanceof FormData)) {
    config.data = { encryptedData: encryptData(config.data) };
  }

  return config;
});

// Response Interceptor (AUTOMATIC DECRYPTION)
API.interceptors.response.use(
  response => {
    if (response.data?.encryptedData) {
      try {
        response.data = decryptData(response.data.encryptedData);
      } catch (e) {
        console.error("Decryption failed", e);
        return Promise.reject(new Error("Data integrity error"));
      }
    }
    return response;
  },
  error => Promise.reject(error)
);

export default API;