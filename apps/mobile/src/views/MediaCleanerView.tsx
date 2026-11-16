import React, { useState } from 'react';
import { GlassCard, GlassButton } from '@voltzity/ui';
import { Image, Trash2, ShieldCheck, CheckSquare, Square, RefreshCw } from 'lucide-react';

/**
 * Mobile media group representation.
 */
export interface MediaGroup {
  /** Unique category identifier */
  id: string;
  /** Human-readable category title */
  name: string;
  /** Number of media items detected */
  count: number;
  /** Estimated size in megabytes */
  sizeMb: number;
  /** Whether this group is selected for batch cleanup */
  selected: boolean;
}

/**
 * Mobile Media & Storage Cleaner View.
 * Provides duplicate photo scanning, old screenshots detection, large video identification,
 * and high-efficiency storage reclaiming for iOS and Android devices.
 *
 * @returns Mobile Media Cleaner component.
 */
export const MediaCleanerView: React.FC = () => {
  /** List of scanned media categories */
  const [groups, setGroups] = useState<MediaGroup[]>([
    { id: '1', name: 'Duplicate Photos & Bursts', count: 42, sizeMb: 340, selected: true },
    { id: '2', name: 'Old Screenshots', count: 86, sizeMb: 180, selected: true },
    { id: '3', name: 'Large Video Downloads', count: 3, sizeMb: 1450, selected: false },
    { id: '4', name: 'App Cache & Temp Photos', count: 120, sizeMb: 290, selected: true },
  ]);

  /** Success notification message */
  const [freedSuccess, setFreedSuccess] = useState<string | null>(null);
  /** Whether a scanning process is underway */
  const [isScanning, setIsScanning] = useState<boolean>(false);

  /** Toggles individual media group selection */
  const toggleSelect = (id: string): void => {
    setGroups((prev) =>
      prev.map((g) => (g.id === id ? { ...g, selected: !g.selected } : g))
    );
  };

  /** Purges a single group */
  const cleanGroup = (id: string, name: string, sizeMb: number): void => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
    setFreedSuccess(`Cleaned ${name} (${sizeMb} MB freed).`);
    setTimeout(() => setFreedSuccess(null), 3000);
  };

  /** Purges all currently selected groups in batch */
  const cleanSelected = (): void => {
    const selected = groups.filter((g) => g.selected);
    if (selected.length === 0) return;

    const totalMb = selected.reduce((sum, g) => sum + g.sizeMb, 0);
    setGroups((prev) => prev.filter((g) => !g.selected));
    setFreedSuccess(`Batch clean complete! Freed ${(totalMb / 1024).toFixed(2)} GB across ${selected.length} categories.`);
    setTimeout(() => setFreedSuccess(null), 3500);
  };

  /** Simulates fresh device storage scan */
  const handleRescan = (): void => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setFreedSuccess('Storage scan complete! All categories updated.');
      setTimeout(() => setFreedSuccess(null), 2500);
    }, 800);
  };

  /** Total selected megabytes available for batch purge */
  const totalSelectedMb: number = groups
    .filter((g) => g.selected)
    .reduce((sum, g) => sum + g.sizeMb, 0);

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Image className="w-4 h-4 text-emerald-600 dark:text-volt-400" />
            Media & Storage Cleaner
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Reclaim phone storage by removing duplicate photos and large videos.
          </p>
        </div>

        <button
          onClick={handleRescan}
          disabled={isScanning}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400 transition-colors"
          title="Rescan Device"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Success Banner */}
      {freedSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{freedSuccess}</span>
        </div>
      )}

      {/* Media Categories List */}
      <div className="space-y-2.5">
        {groups.map((group) => (
          <GlassCard
            key={group.id}
            className={`p-3.5 flex justify-between items-center transition-all ${
              group.selected
                ? 'border-emerald-500/40 bg-emerald-500/5 dark:border-volt-400/40 dark:bg-volt-400/5'
                : 'border-slate-200/80 dark:border-white/10'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => toggleSelect(group.id)}
                className="text-emerald-600 dark:text-volt-400 cursor-pointer shrink-0"
              >
                {group.selected ? (
                  <CheckSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {group.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {group.count} items • {(group.sizeMb / 1024).toFixed(2)} GB
                </div>
              </div>
            </div>

            <GlassButton
              size="sm"
              variant="secondary"
              className="h-7 px-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 border-rose-500/20 hover:bg-rose-500/10 shrink-0"
              icon={<Trash2 className="w-3 h-3" />}
              onClick={() => cleanGroup(group.id, group.name, group.sizeMb)}
            >
              Clean
            </GlassButton>
          </GlassCard>
        ))}

        {groups.length === 0 && (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
            <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Device Storage Clean!</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              Zero duplicate photos or unnecessary cache detected.
            </p>
          </div>
        )}
      </div>

      {/* Batch Action Bar */}
      {groups.length > 0 && (
        <div className="pt-2">
          <GlassButton
            size="md"
            variant="volt"
            className="w-full h-9 text-xs font-bold justify-center shadow-md"
            onClick={cleanSelected}
            disabled={totalSelectedMb === 0}
          >
            Clean Selected ({(totalSelectedMb / 1024).toFixed(2)} GB)
          </GlassButton>
        </div>
      )}
    </div>
  );
};
