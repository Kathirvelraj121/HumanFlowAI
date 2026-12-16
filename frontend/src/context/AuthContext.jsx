import { createContext, useCallback, useContext, useMemo, useState } from "react";

const SESSION_KEY = "hf-auth-session";
const USERS_KEY = "hf-auth-users";

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const AuthContext = createContext({
  user: null,
  isAuthenticated: false,
  login: () => ({ ok: false }),
  register: () => ({ ok: false }),
  logout: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStorage(SESSION_KEY, null));

  const persistSession = useCallback((session) => {
    setUser(session);
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore storage quota errors */
    }
  }, []);

  const register = useCallback(
    ({ name, email, password }) => {
      const normalized = email.trim().toLowerCase();
      const users = readStorage(USERS_KEY, []);
      if (users.some((u) => u.email === normalized)) {
        return { ok: false, error: "An account with this email already exists." };
      }
      const nextUser = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        name: name.trim() || normalized.split("@")[0],
        email: normalized,
        password,
        createdAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(USERS_KEY, JSON.stringify([...users, nextUser]));
      } catch {
        /* ignore */
      }
      const session = { id: nextUser.id, name: nextUser.name, email: nextUser.email };
      persistSession(session);
      return { ok: true, user: session };
    },
    [persistSession],
  );

  const login = useCallback(
    ({ email, password }) => {
      const normalized = email.trim().toLowerCase();
      const users = readStorage(USERS_KEY, []);
      const existing = users.find((u) => u.email === normalized);

      if (existing && existing.password !== password) {
        return { ok: false, error: "Incorrect password for this account." };
      }

      const session = existing
        ? { id: existing.id, name: existing.name, email: existing.email }
        : {
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            name: normalized.split("@")[0].replace(/[._-]+/g, " "),
            email: normalized,
          };

      persistSession(session);
      return { ok: true, user: session };
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    persistSession(null);
  }, [persistSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
