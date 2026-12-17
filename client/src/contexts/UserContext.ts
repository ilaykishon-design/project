import { createContext, useContext } from 'react';
import type { User } from '../types/user';

export type UserContextType = {
    user: User | null;
    setUser: (user: User | null) => void;
    handleLogout: () => void;
};

export const UserContext = createContext<UserContextType | null>(null);

export const useUser = () => {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useUser must be used within a UserContext.Provider");
    }
    return context;
};