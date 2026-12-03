/**
 * Auth context: short access JWT in memory + silent refresh via httpOnly cookie.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { UserProfile } from '../types/api';
import { authAPI } from '../services/api';
import { refreshAccessToken } from '../services/api/authRefresh';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  subscribeAccessToken,
} from '../services/authToken';

function extractHttpStatus(err: unknown): number | undefined {
  const check = (target: unknown): number | undefined => {
    if (
      typeof target === 'object' &&
      target !== null &&
      'response' in target &&
      typeof (target as { response?: { status?: unknown } }).response?.status ===
        'number'
    ) {
      return (target as { response: { status: number } }).response.status;
    }
    return undefined;
  };
  const direct = check(err);
  if (direct !== undefined) return direct;
  if (typeof err === 'object' && err !== null && 'cause' in err) {
    return check((err as { cause?: unknown }).cause);
  }
  return undefined;
}

export type AuthContextValue = {
  token: string | null;
  user: UserProfile | null;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  login: (newToken: string) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  /** False until boot refresh attempt finishes. */
  authReady: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getAccessToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const hadTokenRef = useRef(Boolean(getAccessToken()));

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = subscribeAccessToken((nextToken) => {
      setToken(nextToken);
      if (nextToken) {
        hadTokenRef.current = true;
      } else if (hadTokenRef.current) {
        hadTokenRef.current = false;
        setUser(null);
        queryClient.clear();
      }
    });

    (async () => {
      try {
        const nextToken = await refreshAccessToken({ silent: true });
        if (cancelled) return;
        if (getAccessToken() !== nextToken) {
          setAccessToken(nextToken);
        }
        hadTokenRef.current = Boolean(nextToken);
        setToken(nextToken);
      } catch (err: unknown) {
        if (!cancelled) {
          setToken(null);
          // 401 = no/expired refresh cookie (normal). Other failures are unexpected.
          if (extractHttpStatus(err) !== 401) {
            console.warn('Silent session refresh failed:', err);
          }
        }
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [queryClient]);

  const login = useCallback((newToken: string) => {
    hadTokenRef.current = Boolean(newToken);
    setAccessToken(newToken);
    setToken(newToken);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      // Server may already be unreachable — still clear local session.
      console.warn('Logout request failed:', err);
    }
    hadTokenRef.current = false;
    clearAccessToken();
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: token ?? getAccessToken(),
      user,
      setUser,
      login,
      logout,
      isAuthenticated: Boolean(token ?? getAccessToken()),
      authReady,
    }),
    [token, user, login, logout, authReady]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
