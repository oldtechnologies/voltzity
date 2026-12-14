import { invoke } from '@tauri-apps/api/core';

/**
 * Single CPU core utilization snapshot returned inside `CpuTelemetryDto`.
 */
export interface CpuCoreTelemetryDto {
  id: number;
  core_type: 'Performance' | 'Efficiency' | 'Standard';
  usage_percent: number;
  frequency_mhz: number;
}

/**
 * Live CPU telemetry snapshot returned by `get_cpu_telemetry`.
 */
export interface CpuTelemetryDto {
  brand: string;
  total_usage_percent: number;
  logical_core_count: number;
  physical_core_count: number;
  performance_core_count: number;
  efficiency_core_count: number;
  cores: CpuCoreTelemetryDto[];
}

/**
 * Single network interface throughput snapshot returned inside `NetworkTelemetryDto`.
 */
export interface NetworkInterfaceTelemetryDto {
  name: string;
  rx_bytes_per_sec: number;
  tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  mac_address: string;
}

/**
 * Live network telemetry snapshot returned by `get_network_telemetry`.
 */
export interface NetworkTelemetryDto {
  total_rx_bytes_per_sec: number;
  total_tx_bytes_per_sec: number;
  total_received_bytes: number;
  total_transmitted_bytes: number;
  interfaces: NetworkInterfaceTelemetryDto[];
}

/**
 * Safety whitelist response returned by `get_safety_whitelist`.
 */
export interface SafetyWhitelistDto {
  system_apps: string[];
  pinned_apps: string[];
}

/**
 * Update check response returned by `check_for_updates`.
 */
export interface UpdateCheckResultDto {
  current_version: string;
  latest_version: string;
  update_available: boolean;
  download_url: string | null;
  message: string;
}

/**
 * Memory telemetry snapshot returned by `get_memory_telemetry`.
 */
export interface MemoryTelemetryDto {
  total_bytes: number;
  used_bytes: number;
  available_bytes: number;
  wired_bytes: number;
  compressed_bytes: number;
  cached_bytes: number;
  pressure_percentage: number;
}

/**
 * Battery telemetry snapshot returned by `get_battery_telemetry`.
 */
export interface BatteryTelemetryDto {
  has_battery: boolean;
  charge_percent: number;
  is_charging: boolean;
  is_ac_powered: boolean;
  cycle_count: number;
  health_percent: number;
  temperature_celsius: number;
  power_watts: number;
  condition: string;
  design_capacity_mah?: number;
  nominal_capacity_mah?: number;
}

/**
 * Aggregated process group returned by `get_process_telemetry`.
 */
export interface ProcessGroupDto {
  app_name: string;
  primary_pid: number;
  pids: number[];
  total_memory_bytes: number;
  total_cpu_percentage: number;
  is_protected: boolean;
  is_suspended: boolean;
  status: string;
}

/**
 * Detailed junk folder candidate returned by `scan_detailed_junk`.
 */
export interface DetailedJunkFolderDto {
  id: string;
  category: string;
  name: string;
  path: string;
  size_bytes: number;
  file_count: number;
  selected: boolean;
}

/**
 * Trash operation result returned by `trash_items`.
 */
export interface TrashResultDto {
  paths: string[];
  freed_bytes: number;
  is_dry_run: boolean;
}

/**
 * Installed application package returned by `scan_app_uninstaller`.
 */
export interface InstalledAppDto {
  name: string;
  bundle_id: string | null;
  bundle_path: string;
  version: string | null;
  total_size_bytes: number;
  associated_items: Array<{
    path: string;
    size_bytes: number;
    kind: string;
  }>;
}

/**
 * Persisted Auto-Pilot rule returned by `list_autopilot_rules`.
 */
export interface AutoPilotRuleDto {
  id: number;
  name: string;
  enabled: boolean;
  ram_threshold_percent: number | null;
  idle_minutes_threshold: number | null;
  action: string;
  created_at: string;
}

/**
 * Persisted optimization history record returned by `list_optimization_history`.
 */
export interface OptimizationHistoryDto {
  id: number;
  timestamp: string;
  action_taken: string;
  target: string;
  freed_bytes: number;
}

/**
 * Connected mobile companion device returned by `get_connected_mobile_device`.
 */
export interface ConnectedDeviceDto {
  name: string;
  ip: string;
  mode: string;
  connected_at: string;
  expires_at: number | null;
}

/**
 * Typed Facade/Repository over Tauri desktop IPC commands.
 * Centralizes all `invoke` calls so views remain decoupled from transport details and easily testable.
 */
export const voltzService = {
  /** Returns built-in system apps and user-pinned whitelist apps. */
  getSafetyWhitelist: (): Promise<SafetyWhitelistDto> => invoke('get_safety_whitelist'),

  /** Pins an application name to the hibernation safety whitelist. */
  addWhitelistApp: (appName: string): Promise<string[]> =>
    invoke('add_whitelist_app', { appName }),

  /** Removes a user-pinned application from the safety whitelist. */
  removeWhitelistApp: (appName: string): Promise<string[]> =>
    invoke('remove_whitelist_app', { appName }),

  /** Checks for a newer Voltzity Desktop release. */
  checkForUpdates: (): Promise<UpdateCheckResultDto> => invoke('check_for_updates'),

  /** Restarts the desktop application. */
  restartApplication: (): Promise<void> => invoke('restart_application'),

  /** Fetches live memory telemetry. */
  getMemoryTelemetry: (): Promise<MemoryTelemetryDto> => invoke('get_memory_telemetry'),

  /** Fetches live CPU utilization (average across all cores and per-core metrics). */
  getCpuTelemetry: (): Promise<CpuTelemetryDto> => invoke('get_cpu_telemetry'),

  /** Fetches live network interface throughput and cumulative transfer metrics. */
  getNetworkTelemetry: (): Promise<NetworkTelemetryDto> => invoke('get_network_telemetry'),

  /** Fetches live battery telemetry. */
  getBatteryTelemetry: (): Promise<BatteryTelemetryDto> => invoke('get_battery_telemetry'),

  /** Fetches aggregated process groups. */
  getProcessTelemetry: (): Promise<ProcessGroupDto[]> => invoke('get_process_telemetry'),

  /** Suspends a non-whitelisted application process by PID. */
  freezeAppProcess: (pid: number, name: string): Promise<void> =>
    invoke('freeze_app_process', { pid, name }),

  /** Resumes a previously suspended application process by PID. */
  wakeAppProcess: (pid: number): Promise<void> => invoke('wake_app_process', { pid }),

  /** Trims internal telemetry heap caches and returns freed bytes. */
  trimMemoryCache: (): Promise<number> => invoke('trim_memory_cache'),

  /** Moves validated paths to OS Trash (or simulates when `dryRun` is `true`). */
  trashItems: (paths: string[], dryRun: boolean): Promise<TrashResultDto> =>
    invoke('trash_items', { paths, dryRun }),

  /** Scans granular junk/cache folders. */
  scanDetailedJunk: (): Promise<DetailedJunkFolderDto[]> => invoke('scan_detailed_junk'),

  /** Scans installed macOS applications and associated leftovers. */
  scanAppUninstaller: (): Promise<InstalledAppDto[]> => invoke('scan_app_uninstaller'),

  /** Lists all persisted Auto-Pilot rules. */
  listAutoPilotRules: (): Promise<AutoPilotRuleDto[]> => invoke('list_autopilot_rules'),

  /** Inserts a new Auto-Pilot rule and returns its row ID. */
  addAutoPilotRule: (params: {
    name: string;
    ramThreshold: number | null;
    idleMinutes: number | null;
    action: string;
  }): Promise<number> => invoke('add_autopilot_rule', params),

  /** Lists recent optimization history records. */
  listOptimizationHistory: (limit: number): Promise<OptimizationHistoryDto[]> =>
    invoke('list_optimization_history', { limit }),

  /** Records an optimization action in SQLite history. */
  recordOptimizationAction: (
    action: string,
    target: string,
    freedBytes: number
  ): Promise<void> => invoke('record_optimization_action', { action, target, freedBytes }),

  /** Retrieves the active 6-digit LAN pairing PIN. */
  getLanPairingPin: (): Promise<string> => invoke('get_lan_pairing_pin'),

  /** Rotates and returns a new 6-digit LAN pairing PIN. */
  refreshLanPairingPin: (): Promise<string> => invoke('refresh_lan_pairing_pin'),

  /** Discovers local LAN host IP addresses. */
  getLanHostIps: (): Promise<string[]> => invoke('get_lan_host_ips'),

  /** Retrieves the currently paired mobile companion device, if any. */
  getConnectedMobileDevice: (): Promise<ConnectedDeviceDto | null> =>
    invoke('get_connected_mobile_device'),

  /** Disconnects the active mobile companion device. */
  disconnectMobileDevice: (): Promise<void> => invoke('disconnect_mobile_device'),

  /** Sets the LAN temporary connection timeout preset in seconds. */
  setLanTimeoutPreset: (timeoutSecs: number): Promise<void> =>
    invoke('set_lan_timeout_preset', { timeoutSecs }),

  /** Gets the active LAN temporary connection timeout preset in seconds. */
  getLanTimeoutPreset: (): Promise<number> => invoke('get_lan_timeout_preset'),

  /** Configures desktop account email for LAN pairing. */
  setLanAccountEmail: (email: string): Promise<void> =>
    invoke('set_lan_account_email', { email }),

  /** Exports a compressed diagnostics ZIP bundle and returns its path. */
  exportDiagnosticsZip: (): Promise<string> => invoke('export_diagnostics_zip'),

  /** Installs the Native Messaging manifest for a browser (`chrome`, `brave`, `edge`, `arc`, `firefox`). */
  installBrowserManifest: (browser: string): Promise<string> =>
    invoke('install_browser_manifest', { browser }),
};
