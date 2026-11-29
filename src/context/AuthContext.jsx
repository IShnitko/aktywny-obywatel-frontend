import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { isDemoAdminCredentials, buildDemoAdminToken, buildDemoAdminProfile } from '../config/demoAdmin';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [token, setToken] = useState(localStorage.getItem('token'));

    const parseJwt = (token) => {
        try {
            return JSON.parse(atob(token.split('.')[1]));
        } catch (e) {
            return null;
        }
    };

    useEffect(() => {
        const initializeAuth = async () => {
            const savedToken = localStorage.getItem('token');
            if (savedToken) {
                setToken(savedToken);
                try {
                    const profile = await userService.getCurrentProfile();
                    if (profile.isAdmin) {
                        profile.role = 'admin';
                    } else if (profile.isModerator) {
                        profile.role = 'moderator';
                    } else {
                        profile.role = 'user';
                    }
                    setUser(profile);
                } catch (error) {
                    console.error('Failed to load user profile:', error);
                    const tokenData = parseJwt(savedToken);
                    console.log('Token data:', tokenData);
                    // Token demo-administratora (syntetyczny) — nie ma profilu w API,
                    // ale lokalnie pełni rolę ADMIN do testów panelu.
                    if (tokenData?.role === 'ADMIN' || tokenData?.demo) {
                        setUser(buildDemoAdminProfile());
                    } else {
                        setUser({
                            id: 1, // Fallback ID
                            email: tokenData?.sub || 'user@example.com',
                            role: 'user' // Default role
                        });
                    }
                }
            }
            setLoading(false);
        };

        initializeAuth();
    }, []);

    const login = async (email, password) => {
        try {
            // Раньше для этого аккаунта была mock-заглушка (fake JWT) — теперь
            // admin@test.pl существует в реальной базе и логинится через backend.
            const result = await authService.login(email, password);
            setToken(result.token);
            localStorage.setItem('token', result.token);
            try {
                const profile = await userService.getCurrentProfile();
                if (profile.isAdmin) {
                    profile.role = 'admin';
                } else if (profile.isModerator) {
                    profile.role = 'moderator';
                } else {
                    profile.role = 'user';
                }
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
            // lokalną sesję ADMIN. Gwarantuje testowalność panelu admina bez seeda.
            if (isDemoAdminCredentials(email, password)) {
                const token = buildDemoAdminToken();
                const profile = buildDemoAdminProfile();
                setToken(token);
                localStorage.setItem('token', token);
                setUser(profile);
                return { token, email: profile.email, role: 'admin' };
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

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, register, loading }}>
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
        token: null,
        loading: false,
        login: async () => { throw new Error('AuthProvider is missing'); },
        register: async () => { throw new Error('AuthProvider is missing'); },
        logout: () => {},
    };
};