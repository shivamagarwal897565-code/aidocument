
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState
} from "react";

import {
    registerUser,
    loginUser,
    getCurrentUser
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        const response = await getCurrentUser();

        if (!response.success || !response.user) {
            throw new Error("Unable to retrieve user details.");
        }

        setUser(response.user);

        return response.user;
    }, []);

    useEffect(() => {
        const restoreSession = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                await refreshUser();
            } catch {
                localStorage.removeItem("token");
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        restoreSession();
    }, [refreshUser]);

    const login = async (credentials) => {
        const response = await loginUser(credentials);

        if (!response.success || !response.token) {
            throw new Error(response.message || "Login failed.");
        }

        localStorage.setItem("token", response.token);

        try {
            return await refreshUser();
        } catch (error) {
            localStorage.removeItem("token");
            setUser(null);
            throw error;
        }
    };

    const register = async (userData) => {
        const response = await registerUser(userData);

        if (!response.success || !response.token) {
            throw new Error(response.message || "Registration failed.");
        }

        localStorage.setItem("token", response.token);

        try {
            return await refreshUser();
        } catch (error) {
            localStorage.removeItem("token");
            setUser(null);
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
    };

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        isAuthenticated: Boolean(user)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}
