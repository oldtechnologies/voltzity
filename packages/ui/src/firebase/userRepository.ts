import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import { getFirebaseDb } from './firebaseConfig';
import type {
  AutoPilotRuleDoc,
  DeviceDoc,
  OptimizationLogDoc,
  SubscriptionDoc,
  UserProfileDoc,
} from './types';

/**
 * Sanitizes a raw username/email prefix into a valid 4-20 char handle.
 *
 * @param raw - Candidate username or email local-part.
 * @returns Normalized handle safe for `users/{uid}.username`.
 */
export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  if (cleaned.length >= 4) {
    return cleaned.slice(0, 20);
  }
  return `${cleaned}user`.slice(0, 20);
}

/**
 * Repository managing user profiles, paired devices, subscriptions, Auto Pilot rules,
 * and optimization logs in Cloud Firestore under `users/{uid}`.
 */
export class FirestoreUserRepository {
  /** Firestore instance (injected for testability). */
  private readonly db: Firestore;

  /**
   * @param db - Optional Firestore instance; defaults to singleton {@link getFirebaseDb}.
   */
  constructor(db: Firestore = getFirebaseDb()) {
    this.db = db;
  }

  /**
   * Creates or updates `users/{uid}` without ever escalating `role` on the client.
   *
   * @param profile - User profile fields.
   */
  async upsertUserProfile(
    profile: Omit<UserProfileDoc, 'createdAt' | 'updatedAt' | 'role'>
  ): Promise<UserProfileDoc> {
    if (!profile.uid) {
      throw new Error('User UID is required.');
    }

    const userRef = doc(this.db, 'users', profile.uid);
    const existing = await getDoc(userRef);
    const safeUsername = normalizeHandle(profile.username || profile.email.split('@')[0] || 'user');
    const safeName = (profile.name || safeUsername).trim().slice(0, 80);

    if (existing.exists()) {
      const prev = existing.data() as UserProfileDoc;
      const mergedProviders = Array.from(
        new Set([
          ...(prev.linkedProviders ?? [prev.provider]),
          ...(profile.linkedProviders ?? [profile.provider]),
        ])
      );
      const updated: UserProfileDoc = {
        uid: profile.uid,
        username: prev.username || safeUsername,
        name: safeName,
        email: profile.email.trim(),
        provider: profile.provider,
        linkedProviders: mergedProviders,
        hasChangedUsername: Boolean(prev.hasChangedUsername ?? profile.hasChangedUsername),
        role: prev.role || 'free',
        createdAt: prev.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, updated, { merge: true });
      return updated;
    }

    const created: UserProfileDoc = {
      uid: profile.uid,
      username: safeUsername,
      name: safeName,
      email: profile.email.trim(),
      provider: profile.provider,
      linkedProviders: profile.linkedProviders ?? [profile.provider],
      hasChangedUsername: Boolean(profile.hasChangedUsername),
      role: 'free',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, created);
    return created;
  }

  /**
   * Updates mutable profile fields (`name` and/or one-time `username`) in `users/{uid}`.
   * Enforces the lifetime limit of one username change per user.
   *
   * @param uid - Firebase Auth UID.
   * @param updates - Desired `name` and/or `username` changes.
   * @returns Updated {@link UserProfileDoc}.
   */
  async updateUserProfileFields(
    uid: string,
    updates: { name?: string; username?: string }
  ): Promise<UserProfileDoc> {
    if (!uid) {
      throw new Error('User UID is required.');
    }

    const userRef = doc(this.db, 'users', uid);
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      throw new Error('User profile not found.');
    }

    const prev = existing.data() as UserProfileDoc;
    const nextName =
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim().slice(0, 80)
        : prev.name;

    let nextUsername = prev.username;
    let nextHasChangedUsername = Boolean(prev.hasChangedUsername);

    if (typeof updates.username === 'string' && updates.username.trim()) {
      const candidate = normalizeHandle(updates.username);
      if (candidate !== prev.username) {
        if (nextHasChangedUsername) {
          throw new Error('Username can only be changed once in a lifetime.');
        }
        nextUsername = candidate;
        nextHasChangedUsername = true;
      }
    }

    const updated: UserProfileDoc = {
      ...prev,
      name: nextName,
      username: nextUsername,
      hasChangedUsername: nextHasChangedUsername,
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, updated, { merge: true });
    return updated;
  }

  /**
   * Fetches `users/{uid}` from Firestore.
   *
   * @param uid - Firebase Auth UID.
   * @returns Profile document or `null` if not found.
   */
  async getUserProfile(uid: string): Promise<UserProfileDoc | null> {
    if (!uid) return null;
    const snap = await getDoc(doc(this.db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfileDoc) : null;
  }

  /**
   * Registers or refreshes a device under `users/{uid}/devices/{deviceId}`.
   *
   * @param uid - Owner UID.
   * @param device - Device metadata.
   */
  async registerDevice(uid: string, device: Omit<DeviceDoc, 'lastSeenAt'>): Promise<void> {
    if (!uid || !device.deviceId) {
      throw new Error('UID and deviceId are required.');
    }
    const ref = doc(this.db, 'users', uid, 'devices', device.deviceId);
    await setDoc(
      ref,
      {
        ...device,
        name: device.name.trim().slice(0, 80),
        lastSeenAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  /**
   * Lists up to 20 devices registered to `uid`, ordered by most recently seen.
   *
   * @param uid - Owner UID.
   * @returns Array of {@link DeviceDoc}.
   */
  async listDevices(uid: string): Promise<DeviceDoc[]> {
    if (!uid) return [];
    const q = query(
      collection(this.db, 'users', uid, 'devices'),
      orderBy('lastSeenAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DeviceDoc);
  }

  /**
   * Reads the user's current subscription document (`users/{uid}/subscriptions/current`).
   *
   * @param uid - Owner UID.
   * @returns Current {@link SubscriptionDoc} or `null`.
   */
  async getSubscription(uid: string): Promise<SubscriptionDoc | null> {
    if (!uid) return null;
    const snap = await getDoc(doc(this.db, 'users', uid, 'subscriptions', 'current'));
    return snap.exists() ? (snap.data() as SubscriptionDoc) : null;
  }

  /**
   * Persists an Auto Pilot rule under `users/{uid}/autopilot_rules/{ruleId}`.
   *
   * @param uid - Owner UID.
   * @param rule - Rule configuration.
   */
  async saveAutoPilotRule(uid: string, rule: Omit<AutoPilotRuleDoc, 'updatedAt'>): Promise<void> {
    if (!uid || !rule.id) {
      throw new Error('UID and rule ID are required.');
    }
    await setDoc(
      doc(this.db, 'users', uid, 'autopilot_rules', rule.id),
      {
        ...rule,
        name: rule.name.trim().slice(0, 100),
        trigger: rule.trigger.trim().slice(0, 200),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  /**
   * Appends an immutable optimization action record under `users/{uid}/optimization_logs`.
   *
   * @param uid - Owner UID.
   * @param entry - Optimization log entry.
   */
  async appendOptimizationLog(
    uid: string,
    entry: Omit<OptimizationLogDoc, 'id' | 'timestamp'>
  ): Promise<void> {
    if (!uid) {
      throw new Error('UID is required.');
    }
    await addDoc(collection(this.db, 'users', uid, 'optimization_logs'), {
      kind: entry.kind,
      actionTaken: entry.actionTaken.trim().slice(0, 120),
      target: entry.target.trim().slice(0, 120),
      freedBytes: Math.max(0, Math.round(entry.freedBytes)),
      timestamp: serverTimestamp(),
    });
  }

  /**
   * Fetches up to `maxItems` recent optimization logs for `uid`.
   *
   * @param uid - Owner UID.
   * @param maxItems - Maximum records to return (default 25).
   * @returns Array of {@link OptimizationLogDoc}.
   */
  async listOptimizationLogs(uid: string, maxItems = 25): Promise<OptimizationLogDoc[]> {
    if (!uid) return [];
    const q = query(
      collection(this.db, 'users', uid, 'optimization_logs'),
      orderBy('timestamp', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OptimizationLogDoc, 'id'>),
    }));
  }
}
