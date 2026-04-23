import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type AuthState = {
  token: string | null;
  email: string | null;
};

type AuthContextValue = AuthState & {
  login: (token: string, email: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_TOKEN = 'token';
const STORAGE_EMAIL = 'email';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_TOKEN),
  );
  const [email, setEmail] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_EMAIL),
  );

  const login = useCallback((t: string, em: string) => {
    localStorage.setItem(STORAGE_TOKEN, t);
    localStorage.setItem(STORAGE_EMAIL, em);
    setToken(t);
    setEmail(em);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_TOKEN);
    localStorage.removeItem(STORAGE_EMAIL);
    setToken(null);
    setEmail(null);
  }, []);

  const value = useMemo(
    () => ({ token, email, login, logout }),
    [token, email, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
