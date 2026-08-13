import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';

export interface User {
  username: string;
  avatarUrl: string;
  name?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => void;
  loginWithAccount: (username: string) => Promise<void>;
  loginDemo?: () => void;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USER_STORAGE_KEY = 'pt_repo_manager_demo_user';

const getStoredDemoUser = (): User | null => {
  try {
    const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed?.username || !parsed?.avatarUrl) return null;
    return parsed;
  } catch {
    return null;
  }
};

const storeDemoUser = (user: User) => {
  localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(user));
};

const clearStoredDemoUser = () => {
  localStorage.removeItem(DEMO_USER_STORAGE_KEY);
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.get('/auth/me');
      const userObj = res?.data || res;
      if (userObj?.username) {
        setUser(userObj);
        storeDemoUser(userObj);
        setLoading(false);
        return;
      }
    } catch {
      // Session API error, check localStorage below
    }

    const storedUser = getStoredDemoUser();
    setUser(storedUser);
    setLoading(false);
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const login = () => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
    // Redirect to real GitHub OAuth endpoint (useful for testing real OAuth locally)
    window.location.href = `${backendUrl}/auth/github`;
  };

  const loginWithAccount = async (username: string) => {
    const cleanUsername = username.trim().replace(/^@/, '');
    if (!cleanUsername) return;

    let userData: User;
    try {
      const res: any = await apiClient.post('/auth/login-account', { username: cleanUsername });
      if (res && (res.data || res.username)) {
        userData = res.data || res;
      } else {
        userData = {
          username: cleanUsername,
          name: cleanUsername,
          avatarUrl: `https://avatars.githubusercontent.com/${encodeURIComponent(cleanUsername)}`,
        };
      }
    } catch {
      userData = {
        username: cleanUsername,
        name: cleanUsername,
        avatarUrl: `https://avatars.githubusercontent.com/${encodeURIComponent(cleanUsername)}`,
      };
    }

    setUser(userData);
    storeDemoUser(userData);
    window.location.href = '/dashboard';
  };

  const loginDemo = () => {
    loginWithAccount('tech-lead-demo');
  };

  const logout = async () => {
    try {
      await apiClient.get('/auth/logout');
    } finally {
      clearStoredDemoUser();
      setUser(null);
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithAccount,
        loginDemo,
        logout,
        refetchUser: fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
