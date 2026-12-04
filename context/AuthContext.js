"use client";
// context/AuthContext.js
import { Amplify } from "aws-amplify";
import { amplifyConfig } from "@/lib/cognito";
import { createContext, useContext, useEffect, useState } from "react";
import { getUser, logoutUser } from "@/lib/auth";

Amplify.configure(amplifyConfig); const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUser().then((u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  async function signOut() {
    await logoutUser();
    setUser(null);
  }

  function refreshUser() {
    getUser().then(setUser);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
