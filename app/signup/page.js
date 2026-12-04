"use client";
// app/signup/page.js

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerUser, verifyUser, loginUser } from "@/lib/auth";
import { useAuth } from "@/context/AuthContext";

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) { setError("Passwords don't match."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      await registerUser(email, password, name);
      setStep("confirm");
    } catch (err) {
      setError(err.message || "Sign up failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await verifyUser(email, code);
      await loginUser(email, password);
      await refreshUser();
      router.push("/");
    } catch (err) {
      setError(err.message || "Verification failed. Please check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "12px 16px",
    backgroundColor: "#0a2e1a",
    border: "1px solid #1a5c38",
    borderRadius: "8px",
    color: "#e8f5ec",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "sans-serif",
  };

  const btnStyle = (isLoading) => ({
    width: "100%",
    padding: "14px",
    backgroundColor: isLoading ? "#1a5c38" : "#c9a84c",
    color: isLoading ? "#6b9e7a" : "#0a2e1a",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: isLoading ? "not-allowed" : "pointer",
    letterSpacing: "1px",
    fontFamily: "sans-serif",
  });

  return (
    <div style={{
      minHeight: "100vh",
      backgroundColor: "#0a2e1a",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
    }}>
      <div style={{
        backgroundColor: "#0f3d24",
        border: "1px solid #1a5c38",
        borderRadius: "16px",
        padding: "48px 40px",
        width: "100%",
        maxWidth: "420px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
      }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ fontSize: "36px", marginBottom: "8px" }}>⛳</div>
          <h1 style={{ color: "#c9a84c", fontSize: "28px", margin: 0, letterSpacing: "2px", fontFamily: "Georgia, serif" }}>
            GolfIQ
          </h1>
          <p style={{ color: "#6b9e7a", fontSize: "14px", margin: "8px 0 0", fontFamily: "sans-serif" }}>
            {step === "signup" ? "Create your account" : "Check your email"}
          </p>
        </div>

        {step === "signup" && (
          <form onSubmit={handleSignup}>
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" }}>Your Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="First name" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" }}>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "20px" }}>
              <label style={{ display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" }}>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="At least 8 characters" style={inputStyle} />
              <p style={{ color: "#6b9e7a", fontSize: "12px", margin: "6px 0 0", fontFamily: "sans-serif" }}>
    Must be 8+ characters with an uppercase letter and a symbol
              </p>
            </div>
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" }}>Confirm Password</label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="••••••••" style={inputStyle} />
            </div>
            {error && (
              <div style={{ backgroundColor: "#3d1515", border: "1px solid #7a2020", borderRadius: "8px", padding: "12px 16px", color: "#f5a0a0", fontSize: "14px", marginBottom: "20px", fontFamily: "sans-serif" }}>
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
            <p style={{ textAlign: "center", color: "#6b9e7a", fontSize: "14px", marginTop: "24px", fontFamily: "sans-serif" }}>
              Already have an account?{" "}
              <Link href="/login" style={{ color: "#c9a84c", textDecoration: "none" }}>Sign in</Link>
            </p>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm}>
            <p style={{ color: "#a8d5b5", fontSize: "14px", marginBottom: "24px", fontFamily: "sans-serif", lineHeight: "1.6" }}>
              We sent a 6-digit code to <strong style={{ color: "#e8f5ec" }}>{email}</strong>. Enter it below to activate your account.
            </p>
            <div style={{ marginBottom: "24px" }}>
              <label style={{ display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" }}>Verification Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                placeholder="123456"
                maxLength={6}
                style={{ ...inputStyle, fontSize: "24px", letterSpacing: "8px", textAlign: "center" }}
              />
            </div>
            {error && (
              <div style={{ backgroundColor: "#3d1515", border: "1px solid #7a2020", borderRadius: "8px", padding: "12px 16px", color: "#f5a0a0", fontSize: "14px", marginBottom: "20px", fontFamily: "sans-serif" }}>
                {error}
              </div>
            )}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
