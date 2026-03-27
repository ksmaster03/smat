import axios from 'axios';
import { useAuthStore } from '../stores/auth.js';
export const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
});
// Attach access token to every request
api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token)
        config.headers.Authorization = `Bearer ${token}`;
    return config;
});
let isRefreshing = false;
let queue = [];
// Auto-refresh on 401
api.interceptors.response.use((r) => r, async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) {
        return Promise.reject(error);
    }
    original._retry = true;
    if (isRefreshing) {
        return new Promise((resolve) => {
            queue.push((token) => {
                original.headers.Authorization = `Bearer ${token}`;
                resolve(api(original));
            });
        });
    }
    isRefreshing = true;
    try {
        const { data } = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
        const newToken = data.data.accessToken;
        useAuthStore.getState().setAccessToken(newToken);
        queue.forEach((cb) => cb(newToken));
        queue = [];
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
    }
    catch {
        useAuthStore.getState().clearAuth();
        window.location.href = '/login';
        return Promise.reject(error);
    }
    finally {
        isRefreshing = false;
    }
});
