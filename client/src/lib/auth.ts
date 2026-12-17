import axios from 'axios';

axios.defaults.baseURL = 'http://localhost:3000';

const TOKEN_KEY = 'token';

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

export function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    delete axios.defaults.headers.common['Authorization'];
}

export function getErrorMessage(error: unknown) {
    if (axios.isAxiosError(error)) {
        if (!error.response)
            return 'Cannot reach the server. Is it running?';

        return error.response.data?.message ?? `Request failed (${error.response.status})`;
    }
    return error instanceof Error ? error.message : 'Something went wrong';
}
