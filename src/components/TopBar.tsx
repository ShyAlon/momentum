import { useEffect, useRef, useState } from 'react';
import { useGoogleAuth } from '../state/GoogleAuthContext';

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
  try {
    const base = token.split('.')[1];
    if (!base) return null;
    const normalized = base.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join('')
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export const TopBar = () => {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { clientId, user, setUser, signOut, requestCalendarAccess, hasCalendarAccess } = useGoogleAuth();

  useEffect(() => {
    if (!clientId || user) return;

    let cancelled = false;
    let attempts = 0;

    const init = () => {
      if (cancelled) return;
      const google = window.google;
      if (!google?.accounts?.id || !buttonRef.current) {
        attempts += 1;
        if (attempts < 80) window.setTimeout(init, 100);
        return;
      }

      google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (!response.credential) return;
          const payload = decodeJwtPayload(response.credential);
          if (!payload) return;
          setUser({
            name: typeof payload.name === 'string' && payload.name.trim().length > 0 ? payload.name : 'Google User',
            email: typeof payload.email === 'string' ? payload.email : '',
            avatarUrl: typeof payload.picture === 'string' ? payload.picture : ''
          });
        }
      });

      buttonRef.current.innerHTML = '';
      google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'medium',
        shape: 'pill',
        text: 'signin_with',
        width: 230
      });
      setGoogleReady(true);
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [clientId, user, setUser]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocumentClick = (event: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocumentClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocumentClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="top-bar" data-testid="top-bar">
      <div className="top-bar-left">
        <p className="top-bar-title">Momentum OS</p>
        <p className="top-bar-subtitle">Focused planning system</p>
      </div>
      <div className="top-bar-right">
        {user ? (
          <div className="avatar-menu-wrap" ref={menuRef}>
            <button
              className="avatar-chip avatar-chip-btn"
              data-testid="auth-user-chip"
              title={user.email || user.name}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="avatar-img" data-testid="auth-user-avatar" />
              ) : (
                <span className="avatar-fallback" data-testid="auth-user-avatar-fallback">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="avatar-text">
                <strong>{user.name}</strong>
                {user.email && <small>{user.email}</small>}
              </div>
            </button>
            {menuOpen && (
              <div className="avatar-menu" role="menu" data-testid="auth-avatar-menu">
                {!hasCalendarAccess && (
                  <button
                    className="avatar-menu-item"
                    role="menuitem"
                    onClick={async () => {
                      await requestCalendarAccess();
                      setMenuOpen(false);
                    }}
                    data-testid="google-connect-calendar-btn"
                  >
                    Connect Google Calendar
                  </button>
                )}
                {hasCalendarAccess && (
                  <p className="avatar-menu-note" data-testid="google-calendar-connected-note">Google Calendar connected</p>
                )}
                <button className="avatar-menu-item" role="menuitem" onClick={signOut} data-testid="google-signout-btn">
                  Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="google-auth-slot">
            {clientId ? (
              <div ref={buttonRef} data-testid="google-signin-slot" />
            ) : (
              <p className="muted" data-testid="google-auth-missing-client-id">
                Add `VITE_GOOGLE_CLIENT_ID` to enable Google sign-in.
              </p>
            )}
            {clientId && !googleReady && (
              <p className="muted" data-testid="google-auth-loading">Loading Google sign-in…</p>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
