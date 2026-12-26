/**
 * Mobile Telemetry & Optimization Service.
 * Isolates all Tauri native IPC invocations and WebView Battery API fallbacks
 * from Mobile React views.
 */

/** Per-core CPU telemetry snapshot. */
export interface CpuCore {
  id: number;
  core_type: string;
  usage_percent: number;
  frequency_mhz: number;
}

/** CPU telemetry snapshot. */
export interface CpuSnap {
  brand: string;
  total_usage_percent: number;
  logical_core_count: number;
  physical_core_count: number;
  performance_core_count?: number;
  efficiency_core_count?: number;
  cores: CpuCore[];
}

/** Memory telemetry snapshot. */
export interface MemSnap {
  total_bytes: number;
  used_bytes: number;
  active_bytes: number;
  wired_bytes: number;
  compressed_bytes: number;
  reclaimable_bytes: number;
  pressure_percentage: number;
}

/** Network interface counters. */
export interface NetIface {
  name: string;
  rx_bytes_per_sec: number;
  tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  mac_address: string;
}

/** Network telemetry snapshot. */
export interface NetSnap {
  total_rx_bytes_per_sec: number;
  total_tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  interfaces: NetIface[];
}

/** Grouped OS process entry. */
export interface ProcessDto {
  app_name: string;
  primary_pid: number;
  process_count: number;
  total_memory_bytes: number;
  total_cpu_percentage: number;
  is_protected: boolean;
}

/** Normalized mobile battery snapshot. */
export interface MobileBatterySnap {
  percentage: number;
  healthPercent: number;
  condition: string;
  cycleCount: number;
  watts: number;
  tempCelsius: number;
  isCharging: boolean;
  isAcPowered: boolean;
}

/** Junk folder entry returned by mobile scanner. */
export interface JunkFolderDto {
  id: string;
  title: string;
  path: string;
  size_bytes: number;
  file_count: number;
  category: string;
}

/** Mobile storage capacity summary. */
export interface MobileStorageUsage {
  usedBytes: number;
  totalBytes: number;
}

/**
 * Service wrapper for Mobile Tauri telemetry commands.
 */
export const mobileTelemetryService = {
  /** Fetches battery telemetry from native Tauri or WebView Battery API fallback. */
  async getBatterySnapshot(): Promise<MobileBatterySnap | null> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const mob = await invoke<{
        battery_percentage?: number;
        battery?: {
          has_battery?: boolean;
          is_charging?: boolean;
          is_ac_powered?: boolean;
          health_percent?: number;
          condition?: string;
          cycle_count?: number;
          power_watts?: number;
          temperature_celsius?: number;
        };
      }>('get_mobile_telemetry');

      if (!mob) return null;

      let percentage = Math.round(Number(mob.battery_percentage ?? 0));
      const batt = mob.battery;
      let isCharging = Boolean(batt?.is_charging);
      let isAcPowered = Boolean(batt?.is_ac_powered);

      if (!batt?.has_battery && typeof navigator !== 'undefined' && 'getBattery' in navigator) {
        try {
          const navBatt = await (navigator as unknown as {
            getBattery: () => Promise<{ level?: number; charging?: boolean }>;
          }).getBattery();
          percentage = Math.round(Number(navBatt.level ?? 0) * 100);
          isCharging = Boolean(navBatt.charging);
          isAcPowered = Boolean(navBatt.charging);
        } catch {
          // WebView Battery API unavailable
        }
      }

      return {
        percentage,
        healthPercent: batt?.health_percent && batt.health_percent > 0 ? Number(batt.health_percent) : 100,
        condition: batt?.condition ? String(batt.condition) : 'Normal',
        cycleCount: Number(batt?.cycle_count ?? 0),
        watts: Number(batt?.power_watts ?? 0),
        tempCelsius: Number(batt?.temperature_celsius ?? 0),
        isCharging,
        isAcPowered,
      };
    } catch {
      return null;
    }
  },

  /** Fetches grouped OS process list. */
  async getProcesses(): Promise<ProcessDto[]> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const procs = await invoke<ProcessDto[]>('get_process_telemetry');
      return Array.isArray(procs) ? procs : [];
    } catch {
      return [];
    }
  },

  /** Fetches per-core CPU telemetry snapshot. */
  async getCpuSnapshot(): Promise<CpuSnap | null> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<CpuSnap>('get_cpu_telemetry');
    } catch {
      return null;
    }
  },

  /** Fetches system memory telemetry snapshot. */
  async getMemorySnapshot(): Promise<MemSnap | null> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<MemSnap>('get_memory_telemetry');
    } catch {
      return null;
    }
  },

  /** Fetches network interface telemetry snapshot. */
  async getNetworkSnapshot(): Promise<NetSnap | null> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<NetSnap>('get_network_telemetry');
    } catch {
      return null;
    }
  },

  /** Trims active memory cache and returns freed bytes. */
  async trimMemoryCache(): Promise<number> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<number>('trim_memory_cache');
    } catch {
      return 0;
    }
  },

  /** Scans mobile storage junk folders. */
  async scanJunkFolders(): Promise<JunkFolderDto[]> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const folders = await invoke<JunkFolderDto[]>('scan_detailed_junk_mobile');
      return Array.isArray(folders) ? folders : [];
    } catch {
      return [];
    }
  },

  /** Fetches mobile storage used/total bytes. */
  async getStorageUsage(): Promise<MobileStorageUsage | null> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const mob = await invoke<{ storage_used_bytes?: number; storage_total_bytes?: number }>('get_mobile_telemetry');
      if (!mob) return null;
      return {
        usedBytes: Number(mob.storage_used_bytes ?? 0),
        totalBytes: Number(mob.storage_total_bytes ?? 0),
      };
    } catch {
      return null;
    }
  },

  /** Moves given paths to trash or deletes permanently. */
  async trashPaths(paths: string[], permanent = false): Promise<void> {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('trash_items', { paths, permanent });
  },
};
