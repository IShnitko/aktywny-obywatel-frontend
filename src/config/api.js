import axios from 'axios';

/**
 * Klient API (Faza 2): sesja w ciasteczkach HttpOnly (ao_access + ao_refresh) —
 * tokeny NIE są dostępne dla JavaScriptu, więc zniknęły z localStorage.
 * - withCredentials: ciasteczka sesyjne przy żądaniach (dev cross-origin + prod),
 * - CSRF (Double Submit Cookie): XSRF-TOKEN z ciasteczka → nagłówek X-XSRF-TOKEN
 *   dla żądań mutujących (POST/PUT/PATCH/DELETE),
 * - 401: jedna cicha próba rotacji sesji (POST /api/auth/refresh) i ponowne
 *   żądanie; bez automatycznego przekierowania (gość przegląda publiczne strony).
 */
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? '',
    timeout: 10000,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
    xsrfCookieName: 'XSRF-TOKEN',
    xsrfHeaderName: 'X-XSRF-TOKEN',
});

/** Odczyt ciasteczka CSRF (HttpOnly=false po stronie backendu). */
function readCsrfCookie() {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : null;
}

const MUTATING = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use((config) => {
    const method = (config.method || 'get').toLowerCase();
    if (MUTATING.has(method)) {
        const token = readCsrfCookie();
        if (token && !config.headers['X-XSRF-TOKEN']) {
            config.headers['X-XSRF-TOKEN'] = token;
        }
    }
    return config;
});

/** Rotacja sesji – pojedyncza, wspólna dla współbieżnych 401. */
let refreshPromise = null;

function refreshSession() {
    if (!refreshPromise) {
        // Przez instancję api: withCredentials + nagłówek CSRF (X-XSRF-TOKEN)
        refreshPromise = api.post('/api/auth/refresh')
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const { config, response } = error;
        const originalUrl = config?.url || '';
        const isAuthRequest = originalUrl.includes('/api/auth/');
        // 401 na chronionym zasobie: jedna cicha próba rotacji sesji i ponowne
        // żądanie. Gdy rotacja się nie powiedzie (gość albo unieważniona sesja)
        // NIE przekierowujemy automatycznie – gość ma prawo przeglądać strony
        // publiczne bez sesji; prowadzenie do /logowanie zostawiamy strażnikom
        // tras i stronie logowania (stan `user` = null w AuthContext).
        if (response?.status === 401 && !isAuthRequest && config && !config._retriedAfterRefresh) {
            config._retriedAfterRefresh = true;
            try {
                await refreshSession();
                return api(config); // sesja odnowiona – ponawiamy oryginalne żądanie
            } catch (refreshError) {
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
