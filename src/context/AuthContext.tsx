import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, RegisterDTO, LoginDTO } from '../types/index.js';
import { apiService } from '../services/api.js';
import { firebaseService } from '../services/firebaseService.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (dto: LoginDTO) => Promise<void>;
  register: (dto: RegisterDTO) => Promise<void>;
  logout: () => void;
  setUserDirectly: (user: User) => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY_USER = 'farmsgo_user';
const STORAGE_KEY_TOKEN = 'farmsgo_token';

// Helper to resolve effective KYC status from persistent local overrides and database
export const resolveEffectiveUser = (rawUser: User): User => {
  let effectiveStatus = rawUser.verificationStatus;
  let effectiveRemarks = rawUser.verificationRemarks;
  let effectiveVerifiedAt = rawUser.verifiedAt;

  try {
    const kycMapRaw = localStorage.getItem('farmsgo_kyc_statuses') || '{}';
    const kycMap = JSON.parse(kycMapRaw);
    const override =
      (rawUser.userId && kycMap[rawUser.userId]) ||
      (rawUser.email && kycMap[rawUser.email.trim().toLowerCase()]);

    if (override) {
      effectiveStatus = override.verificationStatus || effectiveStatus;
      effectiveRemarks = override.verificationRemarks || effectiveRemarks;
      effectiveVerifiedAt = override.verifiedAt || effectiveVerifiedAt;
    }
  } catch (e) {}

  return {
    ...rawUser,
    verificationStatus: effectiveStatus || 'NOT_SUBMITTED',
    verificationRemarks: effectiveRemarks,
    verifiedAt: effectiveVerifiedAt,
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize session from localStorage and reconcile with latest status
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
      if (savedUser && savedToken) {
        const parsed = JSON.parse(savedUser);
        const resolved = resolveEffectiveUser(parsed);
        setUser(resolved);
        setToken(savedToken);

        // Fetch latest Firestore profile in background to catch any status updates
        if (resolved.userId) {
          firebaseService
            .getUserById(resolved.userId)
            .then((fresh) => {
              if (fresh) {
                const freshResolved = resolveEffectiveUser({ ...resolved, ...fresh });
                setUser(freshResolved);
                localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(freshResolved));
              }
            })
            .catch(() => {});
        }
      } else {
        setUser(null);
        setToken(null);
      }
    } catch (err) {
      console.error('Error loading session:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Listen to cross-tab storage changes and internal KYC approval events
  useEffect(() => {
    const handleSync = () => {
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser);
          const resolved = resolveEffectiveUser(parsed);
          setUser(resolved);
        } catch (e) {}
      }
    };

    window.addEventListener('storage', handleSync);
    window.addEventListener('farmsgo_kyc_updated', handleSync);
    window.addEventListener('focus', handleSync);

    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('farmsgo_kyc_updated', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  const refreshUser = async (): Promise<User | null> => {
    if (!user?.userId) return null;
    try {
      const fresh = await firebaseService.getUserById(user.userId);
      const base = fresh ? { ...user, ...fresh } : user;
      const resolved = resolveEffectiveUser(base);
      setUser(resolved);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(resolved));
      return resolved;
    } catch (e) {
      console.warn('refreshUser error:', e);
      return user;
    }
  };

  const login = async (dto: LoginDTO) => {
    setIsLoading(true);
    try {
      const res = await apiService.login(dto);
      const resolved = resolveEffectiveUser(res.user);
      setUser(resolved);
      setToken(res.token);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(resolved));
      localStorage.setItem(STORAGE_KEY_TOKEN, res.token);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (dto: RegisterDTO) => {
    setIsLoading(true);
    try {
      const res = await apiService.register(dto);
      const resolved = resolveEffectiveUser(res.user);
      setUser(resolved);
      setToken(res.token);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(resolved));
      localStorage.setItem(STORAGE_KEY_TOKEN, res.token);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    firebaseService.logout().catch(console.error);
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.removeItem(STORAGE_KEY_TOKEN);
  };

  const setUserDirectly = (u: User) => {
    const resolved = resolveEffectiveUser(u);
    setUser(resolved);
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(resolved));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        setUserDirectly,
        refreshUser,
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
