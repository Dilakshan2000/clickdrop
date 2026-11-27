/**
 * ClickDrop Firebase Auth Module
 * Handles all authentication via Firebase Auth (email/password).
 *
 * HOW TO CONFIGURE:
 *   1. Go to https://console.firebase.google.com/
 *   2. Create a project → Enable Authentication → Email/Password sign-in method
 *   3. Create a Firestore database (start in test mode for now)
 *   4. Go to Project Settings → Your apps → Web app → Copy firebaseConfig
 *   5. Replace the FIREBASE_CONFIG object below with your real values
 *
 * This file is imported by:
 *   - services/background.js  (via importScripts in service worker)
 *   - popup/popup.html        (via <script> tag)
 */

// ─── FIREBASE CONFIG ─────────────────────────────────────────────────────────
// Replace these placeholder values with your real Firebase project config.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB7fn1p_sG24w9yf-WWal7ZTp67wNHHu20",
  authDomain: "clickdropreal.firebaseapp.com",
  projectId: "clickdropreal",
  storageBucket: "clickdropreal.firebasestorage.app",
  messagingSenderId: "441012986010",
  appId: "1:441012986010:web:0daf716980967f77a73f23",
  measurementId: "G-31865WPHHW",
};
// ─────────────────────────────────────────────────────────────────────────────

// ─── FIREBASE REST API ENDPOINTS ─────────────────────────────────────────────
// We use the Firebase REST Auth API so the same code works in both
// the popup (window context) and the MV3 service worker (no DOM).
const FB_REST_BASE = "https://identitytoolkit.googleapis.com/v1/accounts";

function _fbUrl(action) {
  return `${FB_REST_BASE}:${action}?key=${FIREBASE_CONFIG.apiKey}`;
}

async function _fbPost(action, body) {
  const res = await fetch(_fbUrl(action), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    // Firebase returns { error: { message: "EMAIL_NOT_FOUND" } } etc.
    const msg = data?.error?.message || "Firebase auth error";
    throw _friendlyError(msg);
  }
  return data;
}

// ─── ERROR MESSAGES ───────────────────────────────────────────────────────────
function _friendlyError(code) {
  const map = {
    EMAIL_NOT_FOUND: "No account found with that email address.",
    INVALID_PASSWORD: "Incorrect password. Please try again.",
    INVALID_EMAIL: "Please enter a valid email address.",
    USER_DISABLED: "This account has been disabled. Contact support.",
    EMAIL_EXISTS: "An account with this email already exists. Please sign in.",
    WEAK_PASSWORD: "Password must be at least 6 characters.",
    TOO_MANY_ATTEMPTS_TRY_LATER:
      "Too many failed attempts. Please try again later.",
    TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
    USER_NOT_FOUND: "Account not found. Please sign in again.",
    INVALID_ID_TOKEN: "Your session is invalid. Please sign in again.",
    MISSING_PASSWORD: "Please enter a password.",
    INVALID_LOGIN_CREDENTIALS: "Invalid email or password.",
  };
  // Firebase sometimes appends extra info after " : "
  const baseCode = String(code).split(" : ")[0].trim();
  return map[baseCode] || `Sign-in error: ${baseCode}`;
}

// ─── SIGN IN ─────────────────────────────────────────────────────────────────
/**
 * Sign in with email + password.
 * Returns a Firebase ID token string (used as the extension's auth token).
 */
async function firebaseSignIn(email, password) {
  const data = await _fbPost("signInWithPassword", {
    email,
    password,
    returnSecureToken: true,
  });
  if (!data.idToken) throw "Sign-in failed: no token returned.";
  // Store refresh token so we can get new ID tokens without re-login
  await _storeRefreshToken(data.refreshToken);
  return data.idToken;
}

// ─── REGISTER ────────────────────────────────────────────────────────────────
/**
 * Create a new account with email + password.
 * Returns a Firebase ID token string.
 */
async function firebaseRegister(email, password) {
  const data = await _fbPost("signUp", {
    email,
    password,
    returnSecureToken: true,
  });
  if (!data.idToken) throw "Registration failed: no token returned.";
  await _storeRefreshToken(data.refreshToken);
  return data.idToken;
}

// ─── VERIFY / REFRESH TOKEN ──────────────────────────────────────────────────
/**
 * Exchange the stored refresh token for a fresh ID token.
 * Returns the new ID token string, or throws if the refresh token is missing/invalid.
 */
async function firebaseVerifyToken(existingIdToken) {
  // Try refresh token first (silent refresh — user stays logged in)
  const refreshToken = await _getRefreshToken();
  if (refreshToken) {
    try {
      const res = await fetch(
        `https://securetoken.googleapis.com/v1/token?key=${FIREBASE_CONFIG.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
        },
      );
      const data = await res.json();
      if (res.ok && data.id_token) {
        // Update stored refresh token (Firebase may rotate it)
        if (data.refresh_token) await _storeRefreshToken(data.refresh_token);
        return data.id_token;
      }
      // Refresh token invalid/expired → force re-login
      await _clearRefreshToken();
      throw "Session expired. Please sign in again.";
    } catch (e) {
      if (typeof e === "string") throw e;
      throw "Session expired. Please sign in again.";
    }
  }
  // No refresh token stored — treat existing ID token as already verified
  // (happens on first load before any refresh token was stored)
  if (existingIdToken) return existingIdToken;
  throw "No active session. Please sign in.";
}

// ─── SIGN OUT ────────────────────────────────────────────────────────────────
async function firebaseSignOut() {
  await _clearRefreshToken();
}

// ─── PASSWORD RESET ──────────────────────────────────────────────────────────
async function firebaseSendPasswordReset(email) {
  await _fbPost("sendOobCode", {
    requestType: "PASSWORD_RESET",
    email,
  });
}

// ─── DECODE EMAIL FROM ID TOKEN ───────────────────────────────────────────────
/**
 * Decode the email claim from a Firebase ID token (JWT).
 * Firebase ID tokens are standard JWTs — we just decode the payload.
 */
function firebaseGetEmailFromToken(idToken) {
  try {
    if (!idToken || typeof idToken !== "string") return null;
    const parts = idToken.split(".");
    if (parts.length !== 3) return null;
    // Base64url → Base64 → JSON
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload.email || null;
  } catch {
    return null;
  }
}

// ─── REFRESH TOKEN STORAGE ───────────────────────────────────────────────────
const FB_REFRESH_TOKEN_KEY = "clickdrop_fb_refresh_token";

async function _storeRefreshToken(token) {
  try {
    // Store in local (not sync) — refresh tokens are device-specific
    if (typeof browser !== "undefined") {
      await browser.storage.local.set({ [FB_REFRESH_TOKEN_KEY]: token });
    } else if (typeof chrome !== "undefined") {
      await new Promise((r) =>
        chrome.storage.local.set({ [FB_REFRESH_TOKEN_KEY]: token }, r),
      );
    }
  } catch {
    /* ignore */
  }
}

async function _getRefreshToken() {
  try {
    if (typeof browser !== "undefined") {
      const r = await browser.storage.local.get(FB_REFRESH_TOKEN_KEY);
      return r[FB_REFRESH_TOKEN_KEY] || null;
    } else if (typeof chrome !== "undefined") {
      return await new Promise((r) =>
        chrome.storage.local.get(FB_REFRESH_TOKEN_KEY, (d) =>
          r(d[FB_REFRESH_TOKEN_KEY] || null),
        ),
      );
    }
  } catch {
    /* ignore */
  }
  return null;
}

async function _clearRefreshToken() {
  try {
    if (typeof browser !== "undefined") {
      await browser.storage.local.remove(FB_REFRESH_TOKEN_KEY);
    } else if (typeof chrome !== "undefined") {
      await new Promise((r) =>
        chrome.storage.local.remove(FB_REFRESH_TOKEN_KEY, r),
      );
    }
  } catch {
    /* ignore */
  }
}

// ─── EXPORT GLOBALS ──────────────────────────────────────────────────────────
// Make functions available globally (used by functions.js and popup.js)
if (typeof globalThis !== "undefined") {
  globalThis.firebaseSignIn = firebaseSignIn;
  globalThis.firebaseRegister = firebaseRegister;
  globalThis.firebaseVerifyToken = firebaseVerifyToken;
  globalThis.firebaseSignOut = firebaseSignOut;
  globalThis.firebaseSendPasswordReset = firebaseSendPasswordReset;
  globalThis.firebaseGetEmailFromToken = firebaseGetEmailFromToken;
  globalThis.FIREBASE_CONFIG = FIREBASE_CONFIG;
}
