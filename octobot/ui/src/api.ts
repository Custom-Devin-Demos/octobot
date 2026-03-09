import axios, { AxiosInstance, AxiosError } from 'axios';

let logoutCallback: (() => void) | null = null;

export function setLogoutCallback(cb: () => void) {
  logoutCallback = cb;
}

function getSession(): string | null {
  return sessionStorage.getItem('session');
}

function createClient(): AxiosInstance {
  const client = axios.create();

  client.interceptors.request.use((config) => {
    const session = getSession();
    if (session) {
      config.headers['session'] = session;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response?.status === 403 && logoutCallback) {
        logoutCallback();
      }
      return Promise.reject(error);
    },
  );

  return client;
}

const client = createClient();

export const api = {
  get: <T>(url: string) => client.get<T>(url),
  post: <T>(url: string, data?: unknown) => client.post<T>(url, data),
  put: <T>(url: string, data?: unknown) => client.put<T>(url, data),
  delete: <T>(url: string) => client.delete<T>(url),
};

export function login(username: string, password: string) {
  return axios.post<{ session: string }>('/auth/login', { username, password });
}

export function checkSession() {
  return api.post('/auth/check', {});
}

export function logout() {
  return api.post('/auth/logout', null);
}
