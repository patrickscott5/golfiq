"use client";
// components/AuthGate.js

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function AuthGate({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        backgroundColor: "#0a2e1a",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "36px", marginBottom: "16px" }}>⛳</div>
          <p style={{ color: "#6b9e7a", fontFamily: "sans-serif", fontSize: "14px" }}>
            Loading...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return children;
}
