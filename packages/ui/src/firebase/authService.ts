import {
  createUserWithEmailAndPassword,
  FacebookAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type Auth,
  type AuthCredential,
  type AuthProvider,
  type Unsubscribe,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { getFirebaseAuth } from './firebaseConfig';
import { TauriOAuthTransport, type OAuthProviderName, type OAuthTransport } from './oauthTransport';
import { FirestoreUserRepository, normalizeHandle } from './userRepository';
import { validateEmailAddress } from '../auth/emailValidation';
import { Logger } from '../utils/logger';
import type { UserProfileDoc } from './types';

/**
 * Coordinates Firebase Authentication (Email/Password, Google, Facebook)
 * with Firestore `users/{uid}` profile persistence and one-time username enforcement.
 */
export class FirebaseAuthService {
  private readonly auth: Auth;
  private readonly repo: FirestoreUserRepository;
  private readonly oauthTransport: OAuthTransport;

  /**
   * @param auth - Optional Firebase Auth instance.
   * @param repo - Optional Firestore user repository.
   * @param oauthTransport - Optional native OAuth transport (defaults to {@link TauriOAuthTransport}).
   */
  constructor(
    auth: Auth = getFirebaseAuth(),
    repo: FirestoreUserRepository = new FirestoreUserRepository(),
    oauthTransport: OAuthTransport = new TauriOAuthTransport()
  ) {
    this.auth = auth;
    this.repo = repo;
    this.oauthTransport = oauthTransport;
  }

  /**
   * Registers a new Email/Password user and creates their `users/{uid}` Firestore profile.
   */
  async signUpWithEmail(
    email: string,
    password: string,
    name: string,
    username: string
  ): Promise<UserProfileDoc> {
    const cleanEmail = email.trim();
    const emailCheck = validateEmailAddress(cleanEmail);
    if (!emailCheck.valid) {
      throw new Error(emailCheck.error || 'Please enter a valid email address.');
    }

    const cred: UserCredential = await createUserWithEmailAndPassword(this.auth, cleanEmail, password);
    const cleanHandle = normalizeHandle(username || cleanEmail.split('@')[0] || 'user');
    const cleanName = name.trim() || cleanHandle;
    await updateProfile(cred.user, { displayName: cleanName });
    try {
      await sendEmailVerification(cred.user);
      Logger.info('FirebaseAuth', `Sent verification email to uid=${cred.user.uid}`);
    } catch (err) {
      Logger.warn('FirebaseAuth', `Could not send verification email: ${String(err)}`);
    }
    Logger.info('FirebaseAuth', `Signed up email user uid=${cred.user.uid}`);

    return this.repo.upsertUserProfile({
      uid: cred.user.uid,
      username: cleanHandle,
      name: cleanName,
      email: cred.user.email || cleanEmail,
      provider: 'password',
      linkedProviders: ['password'],
      hasChangedUsername: false,
    });
  }

  /**
   * Signs in an existing Email/Password user and syncs their `users/{uid}` Firestore profile.
   */
  async signInWithEmail(email: string, password: string): Promise<UserProfileDoc> {
    const cred: UserCredential = await signInWithEmailAndPassword(this.auth, email.trim(), password);
    Logger.info('FirebaseAuth', `Signed in email user uid=${cred.user.uid}`);
    return this.syncSignedInUser(cred.user, 'password', email.trim());
  }

  /**
   * Signs in or signs up with Google OAuth (popup on Web, system-browser PKCE on Tauri).
   */
  async signInWithGoogle(): Promise<UserProfileDoc> {
    const cred = await this.authenticateOAuth('google');
    return this.syncSignedInUser(cred.user, 'google');
  }

  /**
   * Signs in or signs up with Facebook OAuth (popup on Web, system-browser PKCE on Tauri).
   */
  async signInWithFacebook(): Promise<UserProfileDoc> {
    const cred = await this.authenticateOAuth('facebook');
    return this.syncSignedInUser(cred.user, 'facebook');
  }

  /**
   * Links an additional OAuth provider (Google or Facebook) to the currently signed-in user.
   */
  async linkProvider(provider: OAuthProviderName): Promise<UserProfileDoc> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) {
      throw new Error('You must be signed in to link a login provider.');
    }

    let cred: UserCredential;
    if (this.oauthTransport.isNative()) {
      const tokens = await this.oauthTransport.authenticate(provider);
      cred = await linkWithCredential(currentUser, this.buildFirebaseCredential(provider, tokens));
    } else {
      cred = await linkWithPopup(currentUser, this.buildPopupProvider(provider));
    }

    return this.syncSignedInUser(cred.user, provider);
  }

  /**
   * Updates display name and/or one-time lifetime username in Firebase Auth and Firestore.
   */
  async updateProfileDetails(
    uid: string,
    updates: { name?: string; username?: string }
  ): Promise<UserProfileDoc> {
    if (this.auth.currentUser && typeof updates.name === 'string' && updates.name.trim()) {
      await updateProfile(this.auth.currentUser, { displayName: updates.name.trim() });
    }
    const updated = await this.repo.updateUserProfileFields(uid, updates);
    Logger.info('FirebaseAuth', `Updated profile details for uid=${uid}`);
    return updated;
  }

  /**
   * Updates the signed-in user's password via Firebase Authentication (server-side scrypt hashed).
   */
  async updateUserPassword(newPassword: string): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) {
      throw new Error('You must be signed in to update your password.');
    }
    if (newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    await updatePassword(currentUser, newPassword);
    Logger.info('FirebaseAuth', `Updated password for uid=${currentUser.uid}`);
  }

  /**
   * Subscribes to Firebase Auth state changes and resolves the corresponding Firestore profile.
   */
  subscribeToAuthState(onChange: (profile: UserProfileDoc | null) => void): Unsubscribe {
    return onAuthStateChanged(this.auth, async (firebaseUser) => {
      if (!firebaseUser) {
        onChange(null);
        return;
      }
      try {
        const existing = await this.repo.getUserProfile(firebaseUser.uid);
        if (existing) {
          onChange(existing);
          return;
        }
        const synced = await this.syncSignedInUser(firebaseUser, 'password');
        onChange(synced);
      } catch (err) {
        Logger.error('FirebaseAuth', `Failed to hydrate profile for uid=${firebaseUser.uid}: ${String(err)}`);
        onChange(null);
      }
    });
  }

  /**
   * Signs out the currently authenticated Firebase user.
   */
  async signOut(): Promise<void> {
    await signOut(this.auth);
    Logger.info('FirebaseAuth', 'Signed out active Firebase session');
  }

  private async authenticateOAuth(provider: OAuthProviderName): Promise<UserCredential> {
    if (this.oauthTransport.isNative()) {
      const tokens = await this.oauthTransport.authenticate(provider);
      return signInWithCredential(this.auth, this.buildFirebaseCredential(provider, tokens));
    }
    return signInWithPopup(this.auth, this.buildPopupProvider(provider));
  }

  private buildPopupProvider(provider: OAuthProviderName): AuthProvider {
    if (provider === 'google') {
      const google = new GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      return google;
    }
    const facebook = new FacebookAuthProvider();
    facebook.addScope('email');
    facebook.addScope('public_profile');
    return facebook;
  }

  private buildFirebaseCredential(
    provider: OAuthProviderName,
    tokens: { idToken?: string; accessToken?: string }
  ): AuthCredential {
    if (provider === 'google') {
      if (!tokens.idToken && !tokens.accessToken) {
        throw new Error('Google OAuth did not return a valid token.');
      }
      return GoogleAuthProvider.credential(tokens.idToken, tokens.accessToken);
    }
    if (!tokens.accessToken) {
      throw new Error('Facebook OAuth did not return a valid access token.');
    }
    return FacebookAuthProvider.credential(tokens.accessToken);
  }

  private async syncSignedInUser(
    user: User,
    provider: 'password' | 'google' | 'facebook',
    fallbackEmail?: string
  ): Promise<UserProfileDoc> {
    const email = user.email || fallbackEmail || `${user.uid}@users.voltzity.com`;
    const fallbackName = user.displayName || email.split('@')[0] || 'Voltzity User';

    return this.repo.upsertUserProfile({
      uid: user.uid,
      username: normalizeHandle(email.split('@')[0] || 'user'),
      name: fallbackName,
      email,
      provider,
      linkedProviders: [provider],
    });
  }
}
