import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL &&
  !import.meta.env.VITE_API_URL.includes('localhost') &&
  !import.meta.env.VITE_API_URL.includes('127.0.0.1')
    ? import.meta.env.VITE_API_URL
    : '';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
  },
});

export default api;
