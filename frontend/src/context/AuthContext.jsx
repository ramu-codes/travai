/**
 * File: src/context/AuthContext.jsx
 * Purpose: Owns the current account/session and exposes login/register/logout actions.
 * Used by: Navigation, protected routes, auth pages and private feature prompts.
 * Security: The token is cleared when the API rejects session restoration.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('travai-token');
    localStorage.removeItem('travai-user');
    if (!token) { setReady(true); return; }
    let active = true;
    const current = () => active && localStorage.getItem('travai-token') === token;
    authService.profile()
      .then(({ user: currentUser }) => {
        if (current()) setUser(currentUser);
      })
      .catch((error) => {
        if (!current()) return;
        if ([401, 403].includes(error.status)) localStorage.removeItem('travai-token');
        setUser(null);
      })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  function acceptSession(payload) {
    localStorage.setItem('travai-token', payload.token);
    setUser(payload.user);
    setReady(true);
    return payload.user;
  }

  const value = useMemo(() => ({
    user,
    ready,
    login: async (values) => acceptSession(await authService.login(values)),
    register: async (values) => acceptSession(await authService.register(values)),
    logout() {
      localStorage.removeItem('travai-token');
      localStorage.removeItem('travai-user');
      setUser(null);
    },
    async updateProfile(values) {
      const payload = await authService.updateProfile(values);
      setUser(payload.user);
      return payload.user;
    },
    changePassword: async (values) => acceptSession(await authService.changePassword(values)),
  }), [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
