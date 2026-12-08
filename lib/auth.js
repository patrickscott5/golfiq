"use client";
// lib/auth.js
// Auth helper functions using aws-amplify

import {
  signUp,
  confirmSignUp,
  signIn,
  signOut,
  getCurrentUser,
  fetchUserAttributes,
  resetPassword,
  confirmResetPassword,
} from "aws-amplify/auth";

// ── Sign Up ──────────────────────────────────────────────────────────────────
export async function registerUser(email, password, name) {
  return signUp({
    username: email,
    password,
    options: {
      userAttributes: {
        email,
        given_name: name,
        name: name,
      },
    },
  });
}

// ── Confirm Sign Up ───────────────────────────────────────────────────────────
export async function verifyUser(email, code) {
  return confirmSignUp({ username: email, confirmationCode: code });
}

// ── Sign In ──────────────────────────────────────────────────────────────────
// A session left in this browser (e.g. an account that was deleted, or a different golfer) makes
// Amplify refuse with "There is already a signed in user". Clear it and sign in fresh.
export async function loginUser(email, password) {
  try {
    return await signIn({ username: email, password });
  } catch (e) {
    if (e?.name !== "UserAlreadyAuthenticatedException") throw e;
    await signOut();
    return signIn({ username: email, password });
  }
}

// ── Sign Out ─────────────────────────────────────────────────────────────────
export async function logoutUser() {
  return signOut();
}

// ── Get Current User ─────────────────────────────────────────────────────────
export async function getUser() {
  try {
    const user = await getCurrentUser();
    const attributes = await fetchUserAttributes();
    return {
      username: user.username,
      userId: user.userId,
      email: attributes.email,
      name: attributes.given_name,
    };
  } catch {
    return null;
  }
}

// ── Forgot Password — send code ───────────────────────────────────────────────
export async function sendPasswordResetCode(email) {
  return resetPassword({ username: email });
}

// ── Forgot Password — confirm new password ────────────────────────────────────
export async function submitNewPassword(email, code, newPassword) {
  return confirmResetPassword({
    username: email,
    confirmationCode: code,
    newPassword,
  });
}
