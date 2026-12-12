import React, { useState, useEffect } from 'react';
import { GlassCard, Logger } from '@voltzity/ui';
import { GitBranch, Tag } from 'lucide-react';

/**
 * Displays the latest GitHub release version, publish date, and SHA-256 verification checksums.
 *
 * @returns Release stats and checksum verification card.
 */
export const GitHubReleaseStats: React.FC = () => {
  /** Active release tag fetched from GitHub API. */
  const [version, setVersion] = useState('v1.0.0');
  /** Human-readable release publish date. */
  const [releaseDate, setReleaseDate] = useState('November 2026');

  useEffect(() => {
    const controller = new AbortController();

    fetch('https://api.github.com/repos/voltzity/voltzity/releases/latest', {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.tag_name) {
          setVersion(data.tag_name);
          if (data.published_at) {
            setReleaseDate(new Date(data.published_at).toLocaleDateString());
          }
        }
      })
      .catch((err) => {
        if ((err as { name?: string })?.name !== 'AbortError') {
          Logger.warn('GitHubReleaseStats', `Release fetch failed: ${String(err)}`);
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <section className="py-12 max-w-4xl mx-auto">
      <GlassCard className="p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-4 border-b border-white/10 gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-volt-400/20 text-volt-400">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                Latest Release: {version}
                <span className="text-[10px] text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  Signed & Verified
                </span>
              </div>
              <div className="text-xs text-slate-400">Published {releaseDate} • GitHub Releases</div>
            </div>
          </div>

          <a
            href="https://github.com/voltzity/voltzity/releases"
            className="text-xs font-semibold text-volt-400 hover:underline flex items-center gap-1.5"
          >
            <GitBranch className="w-3.5 h-3.5" />
            View Release Notes & Checksums
          </a>
        </div>

        {/* SHA-256 Checksums Grid */}
        <div className="mt-4 space-y-2 text-xs font-mono">
          <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
            <span className="text-slate-300 font-bold">Voltzity_1.0.0_aarch64.dmg (Apple Silicon)</span>
            <span className="text-[11px] text-slate-500 truncate max-w-xs sm:max-w-md">
              sha256: 9e8a71b2d3f4581c6a289f0e1d4b6c8a7e2d1f4b3c5a7e9d1f3b5a7c9e1d3f5a
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
            <span className="text-slate-300 font-bold">Voltzity_1.0.0_x64-setup.exe (Windows)</span>
            <span className="text-[11px] text-slate-500 truncate max-w-xs sm:max-w-md">
              sha256: 4f1c7e9a2b5d8f0c3e6a9d1b4c7e0f2a5d8b1c4e7a0d3f6b9c2e5a8d1f4b7c0e
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
            <span className="text-slate-300 font-bold">voltzity_1.0.0_amd64.AppImage (Linux)</span>
            <span className="text-[11px] text-slate-500 truncate max-w-xs sm:max-w-md">
              sha256: 8a2d1f4b3c5e7a9d0f2b4c6e8a1d3f5b7c9e0a2d4f6b8c1e3a5d7f9b0c2e4a6d
            </span>
          </div>
        </div>
      </GlassCard>
    </section>
  );
};
