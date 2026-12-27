import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FirebaseAuthService } from '../src/firebase/authService';

const mockCreateUser = vi.fn();
const mockSignInEmail = vi.fn();
const mockSignInPopup = vi.fn();
const mockSignInCredential = vi.fn();
const mockLinkPopup = vi.fn();
const mockLinkCredential = vi.fn();
const mockUpdatePassword = vi.fn();
const mockUpdateProfile = vi.fn();
const mockSendEmailVerification = vi.fn();
const mockSignOut = vi.fn();
const mockOnAuthStateChanged = vi.fn();

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    setCustomParameters = vi.fn();
    static credential = vi.fn((idToken?: string, accessToken?: string) => ({
      providerId: 'google.com',
      idToken,
      accessToken,
    }));
  }
  class FacebookAuthProvider {
    addScope = vi.fn();
    static credential = vi.fn((accessToken: string) => ({
      providerId: 'facebook.com',
      accessToken,
    }));
  }
  return {
    GoogleAuthProvider,
    FacebookAuthProvider,
    createUserWithEmailAndPassword: (...args: unknown[]) => mockCreateUser(...args),
    signInWithEmailAndPassword: (...args: unknown[]) => mockSignInEmail(...args),
    signInWithPopup: (...args: unknown[]) => mockSignInPopup(...args),
    signInWithCredential: (...args: unknown[]) => mockSignInCredential(...args),
    linkWithPopup: (...args: unknown[]) => mockLinkPopup(...args),
    linkWithCredential: (...args: unknown[]) => mockLinkCredential(...args),
    updatePassword: (...args: unknown[]) => mockUpdatePassword(...args),
    updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
    sendEmailVerification: (...args: unknown[]) => mockSendEmailVerification(...args),
    signOut: (...args: unknown[]) => mockSignOut(...args),
    onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  };
});

describe('FirebaseAuthService', () => {
  const mockRepo = {
    upsertUserProfile: vi.fn(),
    getUserProfile: vi.fn(),
    updateUserProfileFields: vi.fn(),
  } as any;

  const mockAuth = { currentUser: null as any } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.currentUser = null;
  });

  it('signs up with email/password and creates profile with hasChangedUsername=false', async () => {
    mockCreateUser.mockResolvedValue({
      user: { uid: 'uid_email_1', email: 'test@voltzity.com', displayName: null },
    });
    mockUpdateProfile.mockResolvedValue(undefined);
    mockRepo.upsertUserProfile.mockResolvedValue({
      uid: 'uid_email_1',
      username: 'testuser',
      name: 'Test User',
      email: 'test@voltzity.com',
      provider: 'password',
      hasChangedUsername: false,
      role: 'free',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const profile = await service.signUpWithEmail(
      'test@voltzity.com',
      'Secret123!',
      'Test User',
      'testuser'
    );

    expect(profile.uid).toBe('uid_email_1');
    expect(profile.hasChangedUsername).toBe(false);
    expect(mockRepo.upsertUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: 'uid_email_1',
        provider: 'password',
        hasChangedUsername: false,
      })
    );
  });

  it('signs in with Google via popup on web', async () => {
    mockSignInPopup.mockResolvedValue({
      user: { uid: 'uid_g1', email: 'g@gmail.com', displayName: 'Google User' },
    });
    mockRepo.upsertUserProfile.mockResolvedValue({
      uid: 'uid_g1',
      username: 'ggmail',
      name: 'Google User',
      email: 'g@gmail.com',
      provider: 'google',
      role: 'free',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const profile = await service.signInWithGoogle();

    expect(profile.provider).toBe('google');
    expect(mockSignInPopup).toHaveBeenCalledTimes(1);
  });

  it('signs in with Facebook via popup on web', async () => {
    mockSignInPopup.mockResolvedValue({
      user: { uid: 'uid_fb1', email: 'fb@example.com', displayName: 'FB User' },
    });
    mockRepo.upsertUserProfile.mockResolvedValue({
      uid: 'uid_fb1',
      username: 'fbexample',
      name: 'FB User',
      email: 'fb@example.com',
      provider: 'facebook',
      role: 'free',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const profile = await service.signInWithFacebook();

    expect(profile.provider).toBe('facebook');
    expect(mockSignInPopup).toHaveBeenCalledTimes(1);
  });

  it('uses OAuthTransport + signInWithCredential when provided (Tauri mode)', async () => {
    const fakeTransport = {
      isNative: () => true,
      authenticate: vi.fn().mockResolvedValue({
        provider: 'google',
        idToken: 'fake-id-token',
      }),
    };
    mockSignInCredential.mockResolvedValue({
      user: { uid: 'uid_native', email: 'native@gmail.com', displayName: 'Native User' },
    });
    mockRepo.upsertUserProfile.mockResolvedValue({
      uid: 'uid_native',
      username: 'native',
      name: 'Native User',
      email: 'native@gmail.com',
      provider: 'google',
      role: 'free',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo, fakeTransport);
    const profile = await service.signInWithGoogle();

    expect(fakeTransport.authenticate).toHaveBeenCalledWith('google');
    expect(mockSignInCredential).toHaveBeenCalledTimes(1);
    expect(profile.uid).toBe('uid_native');
  });

  it('links Facebook provider to current user and syncs Firestore profile', async () => {
    mockAuth.currentUser = { uid: 'uid_1', email: 'u@example.com', displayName: 'User One' };
    mockLinkPopup.mockResolvedValue({ user: mockAuth.currentUser });
    mockRepo.upsertUserProfile.mockResolvedValue({
      uid: 'uid_1',
      username: 'userone',
      name: 'User One',
      email: 'u@example.com',
      provider: 'password',
      linkedProviders: ['password', 'facebook'],
      role: 'free',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const profile = await service.linkProvider('facebook');

    expect(mockLinkPopup).toHaveBeenCalledTimes(1);
    expect(profile.linkedProviders).toContain('facebook');
  });

  it('updates profile displayName and enforces repository updateUserProfileFields', async () => {
    mockAuth.currentUser = { uid: 'uid_1', displayName: 'Old' };
    mockUpdateProfile.mockResolvedValue(undefined);
    mockRepo.updateUserProfileFields.mockResolvedValue({
      uid: 'uid_1',
      name: 'New Name',
      username: 'newhandle',
      hasChangedUsername: true,
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const updated = await service.updateProfileDetails('uid_1', {
      name: 'New Name',
      username: 'newhandle',
    });

    expect(mockUpdateProfile).toHaveBeenCalledWith(mockAuth.currentUser, { displayName: 'New Name' });
    expect(updated.hasChangedUsername).toBe(true);
  });

  it('subscribes to onAuthStateChanged and hydrates Firestore profile', async () => {
    const unsubscribe = vi.fn();
    mockOnAuthStateChanged.mockImplementation((_auth: unknown, cb: (u: any) => void) => {
      void cb({ uid: 'uid_sub', email: 'sub@example.com', displayName: 'Sub User' });
      return unsubscribe;
    });
    mockRepo.getUserProfile.mockResolvedValue({
      uid: 'uid_sub',
      username: 'subuser',
      name: 'Sub User',
      email: 'sub@example.com',
      provider: 'google',
      role: 'pro',
    });

    const service = new FirebaseAuthService(mockAuth, mockRepo);
    const received = await new Promise<any>((resolve) => {
      const unsub = service.subscribeToAuthState((profile) => {
        resolve(profile);
      });
      expect(typeof unsub).toBe('function');
    });

    expect(received?.uid).toBe('uid_sub');
    expect(received?.role).toBe('pro');
  });

  it('updates password for signed-in user and rejects short passwords', async () => {
    const service = new FirebaseAuthService(mockAuth, mockRepo);
    await expect(service.updateUserPassword('Secret123!')).rejects.toThrow('must be signed in');

    mockAuth.currentUser = { uid: 'uid_pw' };
    await expect(service.updateUserPassword('123')).rejects.toThrow('at least 6 characters');

    mockUpdatePassword.mockResolvedValue(undefined);
    await service.updateUserPassword('NewSecret123!');
    expect(mockUpdatePassword).toHaveBeenCalledWith(mockAuth.currentUser, 'NewSecret123!');
  });
});
