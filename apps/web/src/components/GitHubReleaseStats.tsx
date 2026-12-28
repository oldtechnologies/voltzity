import React, { useState, useEffect } from 'react';
import { GlassCard, Logger } from '@voltzity/ui';
import { GitBranch, Tag, ShieldCheck } from 'lucide-react';

/**
 * Displays the latest GitHub release status without hardcoded placeholder hashes.
 *
 * @returns Release status card linked to official GitHub Releases.
 */
export const GitHubReleaseStats: React.FC = () => {
  const [version, setVersion] = useState<string | null>(null);
  const [releaseDate, setReleaseDate] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch('https://api.github.com/repos/oldtechnologies/voltzity/releases/latest', {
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
    <section className="py-12 px-4 max-w-4xl mx-auto">
      <GlassCard className="p-6 border-slate-200 dark:border-white/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 dark:bg-volt-400/20 text-emerald-600 dark:text-volt-400">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{version ? `Latest Release: ${version}` : 'Official Release Channel'}</span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Verified Builds
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {releaseDate
                  ? `Published ${releaseDate} • Built-in updater & SHA-256 checksums on GitHub`
                  : 'Automatic in-app updates and SHA-256 checksums published with each release'}
              </div>
            </div>
          </div>

          <a
            href="https://github.com/oldtechnologies/voltzity/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-emerald-600 dark:text-volt-400 hover:underline flex items-center gap-1.5 shrink-0"
          >
            <GitBranch className="w-3.5 h-3.5" />
            View Releases & Checksums
          </a>
        </div>
      </GlassCard>
    </section>
  );
};
