import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

// Read the saved login (if any) once, so a page refresh keeps the user logged in
function loadSavedAuth() {
  try {
    return JSON.parse(localStorage.getItem('medislot-auth')) || { user: null, token: null };
  } catch {
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSavedAuth);

  function login(token, user) {
    const next = { token, user };
    setAuth(next);
    localStorage.setItem('medislot-auth', JSON.stringify(next));
  }

  function logout() {
    setAuth({ user: null, token: null });
    localStorage.removeItem('medislot-auth');
  }

  // role is derived from user so it can never get out of sync
  const value = { user: auth.user, token: auth.token, role: auth.user?.role ?? null, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
