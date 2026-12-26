import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FirestoreUserRepository, normalizeHandle } from '../src/firebase/userRepository';

const mockSetDoc = vi.fn();
const mockGetDoc = vi.fn();
const mockAddDoc = vi.fn();
const mockGetDocs = vi.fn();

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, ...segments: string[]) => ({ path: segments.join('/') })),
  collection: vi.fn((_db, ...segments: string[]) => ({ path: segments.join('/') })),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  query: vi.fn((col) => col),
  orderBy: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}));

describe('Firebase FirestoreUserRepository', () => {
  const fakeDb = {} as any;
  let repo: FirestoreUserRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repo = new FirestoreUserRepository(fakeDb);
  });

  it('normalizes handles safely to 4-20 alphanumeric/underscore characters', () => {
    expect(normalizeHandle('Jane.Doe+1!')).toBe('janedoe1');
    expect(normalizeHandle('ab')).toBe('abuser');
    expect(normalizeHandle('verylongusernameexceedingtwenty')).toHaveLength(20);
  });

  it('creates new user profile with free role by default', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false });
    mockSetDoc.mockResolvedValue(undefined);

    const profile = await repo.upsertUserProfile({
      uid: 'uid_123',
      username: 'Alice!',
      name: 'Alice',
      email: 'alice@example.com',
      provider: 'google',
    });

    expect(profile.role).toBe('free');
    expect(profile.username).toBe('alice');
    expect(mockSetDoc).toHaveBeenCalledTimes(1);
  });

  it('preserves existing role when updating an existing user profile', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        uid: 'uid_pro',
        username: 'alice',
        name: 'Alice',
        email: 'alice@example.com',
        provider: 'google',
        role: 'pro',
        createdAt: '2026-01-01T00:00:00Z',
      }),
    });
    mockSetDoc.mockResolvedValue(undefined);

    const profile = await repo.upsertUserProfile({
      uid: 'uid_pro',
      username: 'alice',
      name: 'Alice Updated',
      email: 'alice@example.com',
      provider: 'google',
    });

    expect(profile.role).toBe('pro');
    expect(profile.name).toBe('Alice Updated');
  });

  it('validates required UID and clamps negative freedBytes on optimization logs', async () => {
    await expect(
      repo.appendOptimizationLog('', {
        kind: 'manual',
        actionTaken: 'Purge Memory',
        target: '4 targets',
        freedBytes: 100,
      })
    ).rejects.toThrow('UID is required');

    mockAddDoc.mockResolvedValue({ id: 'log_1' });
    await repo.appendOptimizationLog('uid_123', {
      kind: 'automated',
      actionTaken: 'Auto Purge',
      target: 'Memory',
      freedBytes: -50,
    });

    expect(mockAddDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'users/uid_123/optimization_logs' }),
      expect.objectContaining({ freedBytes: 0, kind: 'automated' })
    );
  });

  it('allows one-time username update and rejects subsequent username changes', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        uid: 'uid_u1',
        username: 'oldname',
        name: 'Old Name',
        email: 'u1@example.com',
        provider: 'facebook',
        role: 'free',
        hasChangedUsername: false,
        linkedProviders: ['facebook'],
        createdAt: '2026-01-01T00:00:00Z',
      }),
    });
    mockSetDoc.mockResolvedValueOnce(undefined);

    const updated = await repo.updateUserProfileFields('uid_u1', {
      name: 'New Name',
      username: 'newuser',
    });

    expect(updated.name).toBe('New Name');
    expect(updated.username).toBe('newuser');
    expect(updated.hasChangedUsername).toBe(true);

    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        ...updated,
        hasChangedUsername: true,
      }),
    });

    await expect(
      repo.updateUserProfileFields('uid_u1', { username: 'another' })
    ).rejects.toThrow('Username can only be changed once');
  });
});
