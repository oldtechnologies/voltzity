import { apiRequest } from './apiClient';
import type {
  AutoPilotRuleDoc,
  DeviceDoc,
  OptimizationLogDoc,
  SubscriptionDoc,
  UserProfileDoc,
} from './types';

/**
 * Sanitizes a raw username/email prefix into a valid 4-20 char handle.
 */
export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (cleaned.length >= 4) {
    return cleaned.slice(0, 20);
  }
  return `${cleaned}user`.slice(0, 20);
}

/**
 * Repository managing user profiles, devices, subscriptions, Auto-Pilot rules,
 * and optimization logs via the Voltzity Cloudflare Worker + D1 API.
 */
export class CloudflareUserRepository {
  async getUserProfile(): Promise<UserProfileDoc | null> {
    try {
      const res = await apiRequest<{ user: UserProfileDoc }>('/api/auth/me');
      return res.user;
    } catch {
      return null;
    }
  }

  async updateUserProfileFields(updates: {
    name?: string;
    username?: string;
    newPassword?: string;
  }): Promise<UserProfileDoc> {
    const res = await apiRequest<{ user: UserProfileDoc }>('/api/user/profile', {
      method: 'PUT',
      body: updates,
    });
    return res.user;
  }

  async registerDevice(device: Omit<DeviceDoc, 'lastSeenAt'>): Promise<void> {
    if (!device.deviceId) {
      throw new Error('deviceId is required.');
    }
    await apiRequest('/api/user/devices', {
      method: 'POST',
      body: device,
    });
  }

  async listDevices(): Promise<DeviceDoc[]> {
    const res = await apiRequest<{ devices: DeviceDoc[] }>('/api/user/devices');
    return res.devices || [];
  }

  async deleteDevice(deviceId: string): Promise<void> {
    await apiRequest(`/api/user/devices/${encodeURIComponent(deviceId)}`, {
      method: 'DELETE',
    });
  }

  async getSubscription(): Promise<SubscriptionDoc | null> {
    const res = await apiRequest<{ subscription: SubscriptionDoc }>('/api/user/subscription');
    return res.subscription || null;
  }

  async listAutoPilotRules(): Promise<AutoPilotRuleDoc[]> {
    const res = await apiRequest<{ rules: AutoPilotRuleDoc[] }>('/api/user/autopilot-rules');
    return res.rules || [];
  }

  async saveAutoPilotRule(rule: Omit<AutoPilotRuleDoc, 'updatedAt'>): Promise<void> {
    if (!rule.id) {
      throw new Error('Rule ID is required.');
    }
    await apiRequest('/api/user/autopilot-rules', {
      method: 'POST',
      body: rule,
    });
  }

  async deleteAutoPilotRule(ruleId: string): Promise<void> {
    await apiRequest(`/api/user/autopilot-rules/${encodeURIComponent(ruleId)}`, {
      method: 'DELETE',
    });
  }

  async appendOptimizationLog(entry: Omit<OptimizationLogDoc, 'id' | 'timestamp'>): Promise<void> {
    await apiRequest('/api/user/optimization-logs', {
      method: 'POST',
      body: entry,
    });
  }

  async listOptimizationLogs(maxItems = 25): Promise<OptimizationLogDoc[]> {
    const res = await apiRequest<{ logs: OptimizationLogDoc[] }>(
      `/api/user/optimization-logs?limit=${encodeURIComponent(String(maxItems))}`
    );
    return res.logs || [];
  }
}
