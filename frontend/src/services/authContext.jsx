import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("riversentry_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("riversentry_token")));

  useEffect(() => {
    const token = localStorage.getItem("riversentry_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((profile) => {
        setUser(profile);
        localStorage.setItem("riversentry_user", JSON.stringify(profile));
      })
      .catch(() => {
        localStorage.removeItem("riversentry_token");
        localStorage.removeItem("riversentry_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginSuccess = (tokenResp) => {
    localStorage.setItem("riversentry_token", tokenResp.access_token);
    localStorage.setItem("riversentry_user", JSON.stringify(tokenResp.user));
    setUser(tokenResp.user);
  };

  const logout = () => {
    localStorage.removeItem("riversentry_token");
    localStorage.removeItem("riversentry_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginSuccess, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
