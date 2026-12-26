import React from 'react';
import { GlassButton } from '@voltzity/ui';
import { RefreshCw, KeyRound, Clock, ExternalLink } from 'lucide-react';
import type { AppPermissionDisplay } from './appsTypes';

/** Props for AppsPermissionsTab. */
export interface AppsPermissionsTabProps {
  /** Filtered permission entries. */
  items: AppPermissionDisplay[];
  /** Current page index (1-based). */
  currentPage: number;
  /** Fixed page size. */
  pageSize: number;
  /** Active search query string. */
  searchQuery: string;
  /** True while refresh is running. */
  isRefreshing: boolean;
  /** Triggers tab refresh. */
  onRefresh: () => void;
  /** Opens macOS System Settings deep link. */
  onOpenSettings: (url: string) => void;
  /** Renders shared pagination footer. */
  pagination: React.ReactNode;
}

/**
 * Application Privacy & Permissions tab extracted from AppsView.
 */
export const AppsPermissionsTab: React.FC<AppsPermissionsTabProps> = ({
  items,
  currentPage,
  pageSize,
  searchQuery,
  isRefreshing,
  onRefresh,
  onOpenSettings,
  pagination,
}) => (
  <div className="flex-1 min-h-0 flex flex-col">
    <div className="flex items-center justify-between py-3.5 my-0.5 border-b border-slate-200 dark:border-white/10 shrink-0">
      <div>
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
          Application Privacy & Permissions ({items.length})
        </h4>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Review granted macOS permissions and last access activity across installed applications.
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
        title="Refresh application permissions"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600 dark:text-volt-400' : ''}`} />
        <span>Refresh</span>
      </button>
    </div>

    <div className="flex-1 min-h-0 overflow-y-auto smooth-scroll-container space-y-3 pr-1.5 mt-3">
      {items.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((perm) => (
        <div
          key={perm.id}
          className="p-3.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-volt-400/10 border border-emerald-500/20 text-emerald-600 dark:text-volt-400 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{perm.name}</h4>
                <span className="text-[10px] font-mono text-slate-400 truncate">{perm.bundleId}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-volt-400 font-bold border border-emerald-500/20 shrink-0">
                  GRANTED
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                {perm.permissions.map((p) => (
                  <span
                    key={p}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                  >
                    {p}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{perm.lastUsed}</span>
              </div>
            </div>
          </div>

          <GlassButton
            size="sm"
            variant="secondary"
            className="shrink-0 self-end md:self-auto"
            icon={<ExternalLink className="w-3.5 h-3.5" />}
            onClick={() => onOpenSettings(perm.settingsUrl)}
          >
            System Settings
          </GlassButton>
        </div>
      ))}

      {items.length === 0 && (
        <div className="p-8 text-center text-slate-400 text-xs">
          No application permissions found matching &quot;{searchQuery}&quot;.
        </div>
      )}
    </div>

    {pagination}
  </div>
);
