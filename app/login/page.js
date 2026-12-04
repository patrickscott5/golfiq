"use client";
// app/login/page.js

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { loginUser, verifyUser, sendPasswordResetCode, submitNewPassword } from "@/lib/auth";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  // "login" → sign in · "confirm" → account never verified · "forgot" → request reset code · "reset" → enter code + new password
  const [step, setStep] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  // Already signed in? Go straight to the app.
  useEffect(() => {
    if (!authLoading && user) router.replace("/");
  }, [authLoading, user, router]);

  function goTo(next) {
    setError("");
    setNotice("");
    setCode("");
    setStep(next);
  }

  async function finishSignIn() {
    await refreshUser();
    router.push("/");
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await loginUser(email, password);
      const nextStep = result?.nextStep?.signInStep;
      if (nextStep === "CONFIRM_SIGN_UP") {
        goTo("confirm");
      } else if (result?.isSignedIn || nextStep === "DONE") {
        await finishSignIn();
      } else {
        setError("This account needs an extra sign-in step that GolfIQ doesn't support yet.");
      }
    } catch (err) {
      if (err?.name === "UserNotConfirmedException") goTo("confirm");
      else setError(err?.message || "Sign in failed. Please try again.");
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
      await finishSignIn();
    } catch (err) {
      setError(err?.message || "Verification failed. Please check the code and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await sendPasswordResetCode(email);
      goTo("reset");
      setNotice(`We sent a reset code to ${email}.`);
    } catch (err) {
      setError(err?.message || "Couldn't send a reset code. Please check the email address.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await submitNewPassword(email, code, newPassword);
      setPassword("");
      setNewPassword("");
      goTo("login");
      setNotice("Password updated. Sign in with your new password.");
    } catch (err) {
      setError(err?.message || "Couldn't reset your password. Please check the code and try again.");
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
    fontSize: "16px",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "sans-serif",
  };

  const labelStyle = { display: "block", color: "#a8d5b5", fontSize: "13px", marginBottom: "8px", fontFamily: "sans-serif" };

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

  const linkBtn = {
    background: "none",
    border: "none",
    padding: 0,
    color: "#c9a84c",
    fontSize: "14px",
    cursor: "pointer",
    fontFamily: "sans-serif",
  };

  const subtitle = {
    login: "Welcome back",
    confirm: "Verify your email",
    forgot: "Reset your password",
    reset: "Choose a new password",
  }[step];

  const errorBox = error && (
    <div role="alert" style={{ backgroundColor: "#3d1515", border: "1px solid #7a2020", borderRadius: "8px", padding: "12px 16px", color: "#f5a0a0", fontSize: "14px", marginBottom: "20px", fontFamily: "sans-serif" }}>
      {error}
    </div>
  );

  const noticeBox = notice && (
    <div role="status" style={{ backgroundColor: "#123d27", border: "1px solid #1a5c38", borderRadius: "8px", padding: "12px 16px", color: "#a8d5b5", fontSize: "14px", marginBottom: "20px", fontFamily: "sans-serif" }}>
      {notice}
    </div>
  );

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
        padding: "48px 32px",
        width: "100%",
        maxWidth: "420px",
        boxSizing: "border-box",
        boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
      }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ fontSize: "36px", marginBottom: "8px" }}>⛳</div>
          <h1 style={{ color: "#c9a84c", fontSize: "28px", margin: 0, letterSpacing: "2px", fontFamily: "Georgia, serif" }}>
            GolfIQ
          </h1>
          <p style={{ color: "#6b9e7a", fontSize: "14px", margin: "8px 0 0", fontFamily: "sans-serif" }}>{subtitle}</p>
        </div>

        {step === "login" && (
          <form onSubmit={handleLogin}>
            {noticeBox}
            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="email" style={labelStyle}>Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" style={inputStyle} />
            </div>
            <div style={{ marginBottom: "12px" }}>
              <label htmlFor="password" style={labelStyle}>Password</label>
              <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" style={inputStyle} />
            </div>
            <div style={{ textAlign: "right", marginBottom: "24px" }}>
              <button type="button" onClick={() => goTo("forgot")} style={{ ...linkBtn, fontSize: "13px" }}>Forgot password?</button>
            </div>
            {errorBox}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
            <p style={{ textAlign: "center", color: "#6b9e7a", fontSize: "14px", marginTop: "24px", fontFamily: "sans-serif" }}>
              New to GolfIQ?{" "}
              <Link href="/signup" style={{ color: "#c9a84c", textDecoration: "none" }}>Create an account</Link>
            </p>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm}>
            <p style={{ color: "#a8d5b5", fontSize: "14px", marginBottom: "24px", fontFamily: "sans-serif", lineHeight: "1.6" }}>
              Your account isn&apos;t verified yet. Enter the 6-digit code we emailed to <strong style={{ color: "#e8f5ec" }}>{email}</strong>.
            </p>
            <div style={{ marginBottom: "24px" }}>
              <label htmlFor="code" style={labelStyle}>Verification Code</label>
              <input id="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required placeholder="123456" maxLength={6}
                style={{ ...inputStyle, fontSize: "24px", letterSpacing: "8px", textAlign: "center" }} />
            </div>
            {errorBox}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>
            <p style={{ textAlign: "center", marginTop: "24px" }}>
              <button type="button" onClick={() => goTo("login")} style={linkBtn}>← Back to sign in</button>
            </p>
          </form>
        )}

        {step === "forgot" && (
          <form onSubmit={handleForgot}>
            <p style={{ color: "#a8d5b5", fontSize: "14px", marginBottom: "24px", fontFamily: "sans-serif", lineHeight: "1.6" }}>
              Enter your account email and we&apos;ll send you a code to reset your password.
            </p>
            <div style={{ marginBottom: "24px" }}>
              <label htmlFor="forgot-email" style={labelStyle}>Email</label>
              <input id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" style={inputStyle} />
            </div>
            {errorBox}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Sending..." : "Send Reset Code"}
            </button>
            <p style={{ textAlign: "center", marginTop: "24px" }}>
              <button type="button" onClick={() => goTo("login")} style={linkBtn}>← Back to sign in</button>
            </p>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset}>
            {noticeBox}
            <div style={{ marginBottom: "20px" }}>
              <label htmlFor="reset-code" style={labelStyle}>Reset Code</label>
              <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required placeholder="123456" maxLength={6}
                style={{ ...inputStyle, fontSize: "24px", letterSpacing: "8px", textAlign: "center" }} />
            </div>
            <div style={{ marginBottom: "24px" }}>
              <label htmlFor="new-password" style={labelStyle}>New Password</label>
              <input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required placeholder="At least 8 characters" style={inputStyle} />
              <p style={{ color: "#6b9e7a", fontSize: "12px", margin: "6px 0 0", fontFamily: "sans-serif" }}>
                Must be 8+ characters with an uppercase letter and a symbol
              </p>
            </div>
            {errorBox}
            <button type="submit" disabled={loading} style={btnStyle(loading)}>
              {loading ? "Saving..." : "Set New Password"}
            </button>
            <p style={{ textAlign: "center", marginTop: "24px" }}>
              <button type="button" onClick={() => goTo("login")} style={linkBtn}>← Back to sign in</button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
