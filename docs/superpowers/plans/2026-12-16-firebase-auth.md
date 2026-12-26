# Voltzity Firebase Authentication & Cross-Platform OAuth Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver production-ready Email/Password, Google, and Facebook Sign-In/Sign-Up, linked provider management, and Firestore-enforced 1-time lifetime username editing across Browser, Tauri Desktop (macOS/Windows/Linux), and Tauri Mobile (iOS/Android).

**Architecture:** `packages/ui/src/firebase/` owns the shared `FirebaseAuthService`, `FirestoreUserRepository`, PKCE helper, and platform `OAuthTransport` (browser `signInWithPopup` vs Tauri system-browser loopback/deep-link + `signInWithCredential`). Desktop and Mobile Tauri shells wire `tauri-plugin-opener` / `tauri-plugin-deep-link`, allowlist Firebase/Google/Facebook endpoints in CSP, sync sessions via `onAuthStateChanged`, and delegate `firestore.rules` updates to `firestore-rules-author`.

**Tech Stack:** TypeScript, React, Vite, Vitest, Firebase JS SDK `^13.5.0`, Cloud Firestore (`voltzity-db`), Tauri `2.2` (`tauri-plugin-opener`, `tauri-plugin-deep-link`), Rust.

**Spec:** `docs/superpowers/specs/2026-12-16-firebase-auth-design.md`

## Global Constraints
- Tauri Desktop CSP (`apps/desktop/src-tauri/tauri.conf.json`) must allow Firebase Auth, Firestore, Google OAuth, and Facebook Graph API endpoints.
- Embedded WebViews must never load Google or Facebook OAuth pages (RFC 8252 system browser + PKCE only).
- `reservedAccounts.ts` must return `null` for `authenticateReservedAccount` in production builds (`!import.meta.env.DEV` and not Vitest).
- `username` may be changed at most once in a user's lifetime (`hasChangedUsername: false -> true`), enforced in both client and `firestore.rules`.
- `firestore.rules` edits must be delegated to `firestore-rules-author` subagent.

## Review Focus
- `reservedAccounts` dev session must not be wiped by `onAuthStateChanged(null)` when running in local `DEV` mode.
- Signing in with Google/Facebook when `email` is omitted by provider falls back safely without violating `firestore.rules` email validation.
- Attempting a second username edit (`hasChangedUsername === true`) is blocked in UI, repository, and `firestore.rules`.
- Missing OAuth env vars (`VITE_GOOGLE_DESKTOP_CLIENT_ID`, `VITE_GOOGLE_MOBILE_CLIENT_ID`, `VITE_FACEBOOK_APP_ID`) in Tauri native mode produce an actionable error rather than an unhandled rejection.
- `handleSignOut` signs out of Firebase Auth even when offline or when `localStorage` is cleared.

---

### Task 1: Shared Firebase Types, Repository, & Dev-Only Reserved Accounts Gate

**Files:**
- Modify: `packages/ui/src/firebase/types.ts`
- Modify: `packages/ui/src/firebase/userRepository.ts`
- Modify: `packages/ui/src/auth/reservedAccounts.ts`
- Test: `packages/ui/tests/firebaseRepository.test.ts`, `packages/ui/tests/reservedAccounts.test.ts`

**Interfaces:**
- Produces:
  - `AuthProviderKind = 'password' | 'google' | 'facebook' | 'email'`
  - `UserProfileDoc` with `hasChangedUsername: boolean` and `linkedProviders?: AuthProviderKind[]`
  - `FirestoreUserRepository.updateUserProfileFields(uid: string, updates: { name?: string; username?: string }): Promise<UserProfileDoc>`
  - `authenticateReservedAccount` gated behind dev/test check

- [ ] **Step 1: Add failing tests for 1-time username update & dev-only reservedAccounts gate**
- [ ] **Step 2: Run Vitest on `firebaseRepository.test.ts` and `reservedAccounts.test.ts` to verify failures**
- [ ] **Step 3: Update `types.ts`, `userRepository.ts` (`updateUserProfileFields` + `hasChangedUsername` + `linkedProviders`), and `reservedAccounts.ts`**
- [ ] **Step 4: Run Vitest to verify tests pass**

---

### Task 2: Firestore Security Rules Update (via `firestore-rules-author`)

**Files:**
- Modify: `firestore.rules`

**Interfaces:**
- Consumes: `UserProfileDoc` schema (`provider` enum includes `'facebook'`, `hasChangedUsername: bool`, `linkedProviders: list`)

- [ ] **Step 1: Delegate `firestore.rules` update to `firestore-rules-author` subagent** (allow `'facebook'` provider, optional `linkedProviders` list, `hasChangedUsername` bool that can only transition `false -> true` once, and immutable `username` once `hasChangedUsername == true`)
- [ ] **Step 2: Validate rules syntax with `firebase` CLI / rules check if available**

---

### Task 3: Provider-Agnostic `FirebaseAuthService`, PKCE Helper, & OAuth Transport

**Files:**
- Create: `packages/ui/src/firebase/oauthTransport.ts`
- Modify: `packages/ui/src/firebase/authService.ts`
- Modify: `packages/ui/src/firebase/index.ts`
- Test: `packages/ui/tests/authService.test.ts`

**Interfaces:**
- Consumes: `FirestoreUserRepository`, `getFirebaseAuth`
- Produces:
  - `generatePkcePair(): Promise<{ verifier: string; challenge: string }>`
  - `isTauriRuntime(): boolean`
  - `FirebaseAuthService.signInWithGoogle(): Promise<UserProfileDoc>` (popup on web, `signInWithCredential` via `OAuthTransport` on Tauri)
  - `FirebaseAuthService.signInWithFacebook(): Promise<UserProfileDoc>` (popup on web, `signInWithCredential` via `OAuthTransport` on Tauri)
  - `FirebaseAuthService.linkProvider(provider: 'google' | 'facebook'): Promise<UserProfileDoc>`
  - `FirebaseAuthService.updateProfileDetails(uid: string, updates: { name?: string; username?: string }): Promise<UserProfileDoc>`
  - `FirebaseAuthService.subscribeToAuthState(onChange: (profile: UserProfileDoc | null) => void): () => void`

- [ ] **Step 1: Write failing unit tests in `packages/ui/tests/authService.test.ts` covering Email sign-up/sign-in, Google/Facebook popup & credential flows, provider linking, profile/1-time username updates, `onAuthStateChanged` hydration, and `signOut`**
- [ ] **Step 2: Run Vitest to verify tests fail**
- [ ] **Step 3: Implement `oauthTransport.ts` and extend `authService.ts` + `index.ts`**
- [ ] **Step 4: Run Vitest to verify all `packages/ui` tests pass**

---

### Task 4: Tauri Desktop & Mobile OAuth Rust Transport + CSP

**Files:**
- Modify: `apps/desktop/src-tauri/Cargo.toml`
- Modify: `apps/desktop/src-tauri/tauri.conf.json` (CSP `connect-src`)
- Modify: `apps/desktop/src-tauri/src/lib.rs` (or `main.rs` + `commands` — register `tauri-plugin-opener` and `oauth_loopback_sign_in`)
- Modify: `apps/desktop/src-tauri/capabilities/default.json` (if present)
- Modify: `apps/mobile/src-tauri/Cargo.toml`
- Modify: `apps/mobile/src-tauri/src/lib.rs` (register `tauri-plugin-opener` and `tauri-plugin-deep-link`)
- Modify: `firebase.json` (add `http://localhost:1421` to `authorizedRedirectUris`)

- [ ] **Step 1: Inspect `apps/desktop/src-tauri/src/` and `apps/mobile/src-tauri/src/` entrypoints and capabilities**
- [ ] **Step 2: Add `tauri-plugin-opener` + `oauth_loopback_sign_in` Rust command in `apps/desktop/src-tauri` and update CSP in `tauri.conf.json`**
- [ ] **Step 3: Add `tauri-plugin-opener` + `tauri-plugin-deep-link` in `apps/mobile/src-tauri`**
- [ ] **Step 4: Run `cargo check` in `apps/desktop/src-tauri` and `apps/mobile/src-tauri` to verify Rust builds cleanly**

---

### Task 5: Desktop & Mobile Auth Modals, Profile Management, & App Session Sync

**Files:**
- Modify: `apps/desktop/src/components/AuthModal.tsx`
- Modify: `apps/desktop/src/components/EditProfileModal.tsx`
- Modify: `apps/desktop/src/App.tsx`
- Modify: `apps/mobile/src/components/MobileAuthModal.tsx`
- Modify: `apps/mobile/src/components/MobileProfileModal.tsx`
- Modify: `apps/mobile/src/App.tsx`
- Test: `apps/desktop/tests/`, `apps/mobile/tests/`

- [ ] **Step 1: Add Facebook Sign-In/Sign-Up button & shared OAuth error handling to `AuthModal.tsx` and `MobileAuthModal.tsx`**
- [ ] **Step 2: Update `EditProfileModal.tsx` and `MobileProfileModal.tsx` to display linked providers (Google, Facebook, Email/Password), allow linking providers, and sync `name` + 1-time `username` edits via `FirebaseAuthService.updateProfileDetails`**
- [ ] **Step 3: Wire `subscribeToAuthState` and `await FirebaseAuthService.signOut()` in `apps/desktop/src/App.tsx` and `apps/mobile/src/App.tsx`**
- [ ] **Step 4: Run full workspace test suite (`pnpm test`) and typechecks/builds**

---

### Task 6: Firebase Deployment & Live Test User Verification

- [ ] **Step 1: Check `firebase-tools` auth status and deploy `auth` + `firestore` rules to `voltzity`**
- [ ] **Step 2: Run live Email/Password Sign-Up + Sign-In smoke test with a test username/password against Firebase Auth (or verify via Firebase Auth REST/SDK) and clean up or report exact test account details + any manual Console setup (Facebook App ID/Secret, Google Mobile OAuth clients, `assetlinks.json` / `apple-app-site-association`)**
