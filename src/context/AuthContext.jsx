import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { isDemoAdminCredentials, buildDemoAdminProfile } from '../config/demoAdmin';

/**
 * Sesja użytkownika (Faza 2): tokeny nie istnieją po stronie JavaScriptu —
 * backend wystawia je w ciasteczkach HttpOnly (ao_access + ao_refresh).
 * Stan konta (profil + rola) odświeżany przez GET /api/users/profile;
 * 401 obsługuje klient API cichą rotacją sesji (/api/auth/refresh).
 */
const AuthContext = createContext();

const applyRole = (profile) => {
    if (profile.isAdmin) {
        profile.role = 'admin';
    } else if (profile.isModerator) {
        profile.role = 'moderator';
    } else {
        profile.role = 'user';
    }
    return profile;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initializeAuth = async () => {
            try {
                // Sesja istnieje, jeśli backend ma ważne ciasteczka ao_access/ao_refresh
                const profile = applyRole(await userService.getCurrentProfile());
                setUser(profile);
            } catch (error) {
                // Access token wygasł? – jedna cicha próba rotacji sesji
                try {
                    await authService.refresh();
                    const profile = applyRole(await userService.getCurrentProfile());
                    setUser(profile);
                } catch (refreshError) {
                    // Brak sesji (gość) – normalny stan dla niezalogowanego
                    console.debug('Brak aktywnej sesji (gość):', refreshError?.response?.status);
                }
            }
            setLoading(false);
        };

        initializeAuth();
    }, []);

    const login = async (email, password) => {
        try {
            const result = await authService.login(email, password);
            try {
                const profile = applyRole(await userService.getCurrentProfile());
                setUser(profile);
            } catch {
                setUser({
                    id: 1, // Fallback ID
                    email: result.email,
                    role: result.role || 'user',
                    ...result
                });
            }
            return result;
        } catch (error) {
            // Awaryjna ścieżka demo: jeśli backend odrzucił logowanie (lub leży),
            // a dane odpowiadają wbudowanemu kontu administratora — otwieramy
            // lokalną sesję ADMIN (wyłącznie po stronie UI; backend nie rozpozna
            // tej sesji, bo nie wystawia on ciasteczek).
            if (isDemoAdminCredentials(email, password)) {
                const profile = buildDemoAdminProfile();
                setUser(profile);
                return { email: profile.email, role: 'admin' };
            }
            console.error('Login error:', error);
            throw error;
        }
    };

    const register = async (email, password, phoneNumber, firstName, lastName) => {
        try {
            const result = await authService.register(email, password, phoneNumber, firstName, lastName);
            console.log(window.location.origin + "/weryfikacja?token=" + result.verificationToken);
            return result;
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    };

    const logout = async () => {
        // Backend odwołuje refresh token (rodzinę) i czyści ciasteczka
        await authService.logout();
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, register, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    // Bez provider (np. w izolowanych sekcjach/testach) zwracamy bezpieczny
    // stan gościa zamiast rzucać błąd — komponenty i tak sprawdzają `user`.
    return context ?? {
        user: null,
        loading: false,
        login: async () => { throw new Error('AuthProvider is missing'); },
        register: async () => { throw new Error('AuthProvider is missing'); },
        logout: () => {},
    };
};
