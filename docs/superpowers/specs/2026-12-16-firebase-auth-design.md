# Voltzity Firebase Authentication & Cross-Platform OAuth Design

**Date:** 2026-12-16  
**Project:** `voltzity` (Browser Dev, Tauri Desktop macOS/Windows/Linux, Tauri Mobile iOS/Android)  
**Status:** Ready for Approval

## 1. Intent & Why

Voltzity is preparing for global production release across Desktop (macOS, Windows, Linux) and Mobile (iOS, Android). Users need production-grade Sign-In and Sign-Up with **Email/Password**, **Google**, and **Facebook**, plus profile management to view/manage sign-in options, edit their display **name**, and edit their **username** (strictly **once in a lifetime**, enforced in Firestore).

Existing workspace files scaffold `FirebaseAuthService` (`packages/ui/src/firebase/authService.ts`), `FirestoreUserRepository` (`packages/ui/src/firebase/userRepository.ts`), `firebase.json`, `firestore.rules`, and modal wiring in Desktop/Mobile. However, the current setup relies on `signInWithPopup` (blocked in Tauri embedded WebViews), lacks Facebook OAuth, lacks `onAuthStateChanged` session sync, does not call `FirebaseAuthService.signOut()`, blocks Firebase network calls via Desktop Tauri CSP, stores profile edits (`name`, `username`) in `localStorage` only, and leaves hardcoded dev `reservedAccounts` active in production builds.

## 2. Goals, Non-Goals, and Anti-Goals

**Goals:**
- Production Sign-In & Sign-Up for **Email/Password**, **Google**, and **Facebook** across Browser, Desktop (macOS/Windows/Linux), and Mobile (iOS/Android).
- Clean, SOLID `OAuthProviderAdapter` + `signInWithCredential` pipeline in `@voltzity/ui` shared by Google and Facebook.
- Profile management in Desktop (`EditProfileModal`) and Mobile (`MobileProfileModal`) synced to Firebase Auth + Firestore `users/{uid}` (`voltzity-db`), enforcing **1-time lifetime username edit** in both UI and `firestore.rules`, plus viewing/linking sign-in providers.
- Single source of truth for auth state via `onAuthStateChanged` and real `FirebaseAuthService.signOut()`.
- Production hardening: Tauri CSP allowlist, `reservedAccounts` gated to dev-only, and `firebase deploy --only auth,firestore`.

**Non-Goals:**
- Adding auth UI to the static marketing landing page `apps/web/src/App.tsx` ("Web" means browser runtime for the app/dev targets).
- Building a custom backend auth server.

**Anti-Goals:**
- Opening Google/Facebook OAuth inside an embedded WebView (`WKWebView` / Android `WebView`), which Google blocks with `403: disallowed_useragent`.
- Shipping hardcoded test credentials (`reservedAccounts.ts`) active in production bundles.
- Allowing unlimited username changes or client-side role escalation in `localStorage`.

## 3. Constraints

- **Monorepo stack:** TypeScript + React + Vite (`packages/ui`, `apps/desktop`, `apps/mobile`), Firebase JS SDK `^13.5.0`, Firestore database `voltzity-db`.
- **Tauri v2:** `apps/desktop/src-tauri` (macOS/Windows/Linux) and `apps/mobile/src-tauri` (iOS/Android), bundle identifier `com.oldtechnologies.voltzity`.
- **Desktop CSP:** `apps/desktop/src-tauri/tauri.conf.json` `connect-src` currently blocks all Firebase Auth, Firestore, Google, and Facebook OAuth endpoints.
- **RFC 8252 (OAuth for Native Apps):** Desktop and Mobile must use the OS system browser (with PKCE), never embedded WebViews.
- **Firebase Console Dependency:** `firebase deploy --only auth` enables Email/Password and Google; Facebook App ID/Secret must be enabled in Firebase Console by the project owner.

## 4. Approaches Considered

1. **System-Browser PKCE OAuth + `signInWithCredential` (Desktop/Mobile) & `signInWithPopup` (Web) — Selected**
   - **Browser:** Uses `signInWithPopup` directly for Google and Facebook.
   - **Desktop (macOS/Windows/Linux):** Rust command `oauth_loopback_sign_in` binds `127.0.0.1:0`, opens OS browser via `tauri-plugin-opener` with PKCE, captures the callback, exchanges the code in Rust (keeping `client_secret` out of the JS bundle), and returns the token to `FirebaseAuthService.signInWithCredential`.
   - **Mobile (iOS/Android):** Opens OS browser / Custom Tab via `tauri-plugin-opener` and receives callback via **Verified HTTPS App Link / Universal Link** (`https://voltzity.firebaseapp.com/auth/callback`) with `tauri-plugin-deep-link`, then calls `signInWithCredential`. One shared flow works for both Google and Facebook.
   - **Trade-offs:** Requires `tauri-plugin-opener`, `tauri-plugin-deep-link`, OAuth client IDs in env, and `assetlinks.json` / `apple-app-site-association` on Firebase Hosting, but is 100% store-compliant and DRY across providers.

2. **Web SDK `signInWithPopup` / `signInWithRedirect` Only — Rejected**
   - Google blocks embedded WebViews (`403: disallowed_useragent`), and `tauri://localhost` cannot host popup callbacks.

## 5. Architecture & Key Decisions

### 5.1 Shared Auth & Profile Layer (`packages/ui/src/firebase/`)
- **Provider-agnostic OAuth (`authService.ts`):**
  - Support `signInWithEmail`, `signUpWithEmail`, `signInWithGoogle`, `signInWithFacebook`, `linkWithGoogle`, `linkWithFacebook`, and `signOut`.
  - Browser uses `signInWithPopup` / `linkWithPopup`; Tauri Desktop & Mobile use `GoogleAuthProvider.credential(idToken)` / `FacebookAuthProvider.credential(accessToken)` + `signInWithCredential` / `linkWithCredential`.
  - Expose `subscribeToAuthState(callback)` wrapping `onAuthStateChanged` + `FirestoreUserRepository.getUserProfile(uid)`.
- **Profile & 1-Time Username Rule (`userRepository.ts`, `types.ts`, `firestore.rules`):**
  - Add `hasChangedUsername: boolean` (default `false` for OAuth/email sign-ups unless explicitly chosen at sign-up) and `linkedProviders` to `UserProfileDoc`.
  - `updateUserProfile(uid, { name, username })` updates Firebase Auth `displayName` and Firestore `users/{uid}`.
  - `firestore.rules` enforces: `hasChangedUsername` can only transition `false -> true` once, and `username` is immutable once `hasChangedUsername == true`.
  - Role/entitlement comes from Firestore `users/{uid}.role` (never trusted from `localStorage` in production).

### 5.2 Tauri Desktop & Mobile OAuth Transport
- **Desktop (`apps/desktop/src-tauri`):** `tauri-plugin-opener` + Rust `oauth_loopback_sign_in` (`127.0.0.1:0` listener, PKCE verifier/challenge, Rust-side `/token` exchange so `client_secret` stays out of JS).
- **Mobile (`apps/mobile/src-tauri`):** `tauri-plugin-opener` + `tauri-plugin-deep-link` configured for verified HTTPS App Links / Universal Links (`https://voltzity.firebaseapp.com/auth/callback`).

### 5.3 App Shell & Security Hardening
- **CSP (`apps/desktop/src-tauri/tauri.conf.json`):** Allow `https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://oauth2.googleapis.com https://www.googleapis.com https://graph.facebook.com` in `connect-src`.
- **Sign-out & Session Sync (`apps/desktop/src/App.tsx`, `apps/mobile/src/App.tsx`):** `handleSignOut` awaits `FirebaseAuthService.signOut()`; `onAuthStateChanged` hydrates active session (exempting `DEV`-only `reservedAccounts` from `null` reset).
- **Dev-only Reserved Accounts (`packages/ui/src/auth/reservedAccounts.ts`):** `authenticateReservedAccount` returns `null` outside `import.meta.env.DEV` / test env.
- **UI (`AuthModal.tsx`, `MobileAuthModal.tsx`, `EditProfileModal.tsx`, `MobileProfileModal.tsx`):** Add Facebook Sign-In/Sign-Up button, display linked providers + link action, and sync `name` + 1-time `username` edits to Firestore.
- **Firebase Config (`firebase.json`):** Add `http://localhost:1421` to `authorizedRedirectUris` and deploy `auth` + `firestore` rules.

## 6. What's Left to the Builder

- Exact crate versions for `tauri-plugin-opener` and `tauri-plugin-deep-link` compatible with Tauri `2.2`.
- PKCE helper using Web Crypto (`crypto.subtle`) and clean unit tests mocking `firebase/auth`, `FirestoreUserRepository`, and `reservedAccounts` prod-gate.
- Clear error handling when OAuth env vars (`VITE_GOOGLE_DESKTOP_CLIENT_ID`, `VITE_GOOGLE_MOBILE_CLIENT_ID`, `VITE_FACEBOOK_APP_ID`) are not yet set.
