import axios from 'axios';
import { endpoints } from './endpoints';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15000,
});

let csrfToken;
api.interceptors.request.use(async config => {
  if (!['get', 'head', 'options'].includes(config.method)) {
    if (!csrfToken) await api.get(endpoints.csrf);
    config.headers.set('X-CSRF-Token', csrfToken);
  }
  return config;
});

api.interceptors.response.use(response => {
  const token = response.data?.data?.csrfToken;
  if (token) csrfToken = token;
  if (response.config.url === endpoints.logout) csrfToken = undefined;
  return response;
}, error => {
  if (error.response?.data?.code === 'CSRF') csrfToken = undefined;
  return Promise.reject(error);
});

export default api;
