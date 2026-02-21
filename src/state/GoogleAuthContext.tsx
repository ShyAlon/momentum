import { createContext, useContext, useMemo, useRef, useState } from 'react';

type AuthUser = {
  name: string;
  email: string;
  avatarUrl: string;
};

type GoogleAuthContextValue = {
  clientId: string;
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  isLoggedIn: boolean;
  accessToken: string | null;
  hasCalendarAccess: boolean;
  requestCalendarAccess: () => Promise<string | null>;
  signOut: () => void;
};

const USER_STORAGE_KEY = 'momentum_os_google_user_v1';
const TOKEN_STORAGE_KEY = 'momentum_os_google_token_v1';

const GoogleAuthContext = createContext<GoogleAuthContextValue | undefined>(undefined);

export const GoogleAuthProvider = ({ children }: { children: React.ReactNode }) => {
  const clientId = useMemo(() => (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim(), []);
  const storedTokenExpiry = useMemo(() => {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return 0;
    try {
      const parsed = JSON.parse(raw) as { expiresAt: number };
      return typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0;
    } catch {
      return 0;
    }
  }, []);

  const [user, setUserState] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AuthUser;
      if (typeof parsed.name !== 'string' || typeof parsed.email !== 'string' || typeof parsed.avatarUrl !== 'string') return null;
      return parsed;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  });

  const [accessToken, setAccessToken] = useState<string | null>(() => {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { accessToken: string; expiresAt: number };
      if (typeof parsed.accessToken !== 'string' || typeof parsed.expiresAt !== 'number') return null;
      if (Date.now() >= parsed.expiresAt) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        return null;
      }
      return parsed.accessToken;
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }
  });

  const tokenExpiryRef = useRef<number>(storedTokenExpiry);

  const tokenClientRef = useRef<GoogleTokenClient | null>(null);

  const setUser = (nextUser: AuthUser | null) => {
    setUserState(nextUser);
    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  };

  const signOut = () => {
    window.google?.accounts?.id?.disableAutoSelect();
    setUser(null);
    setAccessToken(null);
    tokenExpiryRef.current = 0;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  };

  const requestCalendarAccess = async (): Promise<string | null> => {
    if (!clientId || !user) return null;
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2?.initTokenClient) return null;

    const now = Date.now();
    const stillValid = !!accessToken && tokenExpiryRef.current > now + 30_000;
    if (stillValid) return accessToken;

    if (!tokenClientRef.current) {
      tokenClientRef.current = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/calendar.events',
        callback: () => {}
      });
    }

    const tokenClient = tokenClientRef.current;
    return await new Promise<string | null>((resolve) => {
      tokenClient.callback = (response: GoogleTokenResponse) => {
        if (!response.access_token || response.error) {
          resolve(null);
          return;
        }
        const expiresInSec = typeof response.expires_in === 'number' ? response.expires_in : 3600;
        const expiresAt = Date.now() + expiresInSec * 1000;
        tokenExpiryRef.current = expiresAt;
        setAccessToken(response.access_token);
        localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ accessToken: response.access_token, expiresAt }));
        resolve(response.access_token);
      };
      tokenClient.requestAccessToken({ prompt: stillValid ? '' : 'consent' });
    });
  };

  const value: GoogleAuthContextValue = {
    clientId,
    user,
    setUser,
    isLoggedIn: !!user,
    accessToken,
    hasCalendarAccess: !!accessToken && tokenExpiryRef.current > Date.now() + 30_000,
    requestCalendarAccess,
    signOut
  };

  return <GoogleAuthContext.Provider value={value}>{children}</GoogleAuthContext.Provider>;
};

export const useGoogleAuth = () => {
  const ctx = useContext(GoogleAuthContext);
  if (!ctx) throw new Error('useGoogleAuth must be used within GoogleAuthProvider');
  return ctx;
};
