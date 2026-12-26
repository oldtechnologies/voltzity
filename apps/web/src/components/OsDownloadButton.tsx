import React, { useState, useEffect } from 'react';
import { Download, ChevronDown, Apple, Monitor, Smartphone, Terminal } from 'lucide-react';
import { detectOs, detectOsAsync, OsDownloadInfo } from '../utils/osDetector';

export const OsDownloadButton: React.FC = () => {
  const [downloadInfo, setDownloadInfo] = useState<OsDownloadInfo>(() => detectOs());

  const [isOpenMenu, setIsOpenMenu] = useState(false);

  useEffect(() => {
    let active = true;
    detectOsAsync().then((info) => {
      if (active) setDownloadInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const otherPlatforms = [
    { name: 'macOS (Apple Silicon)', ext: '.dmg', icon: <Apple className="w-4 h-4" /> },
    { name: 'macOS (Intel)', ext: '.dmg', icon: <Apple className="w-4 h-4" /> },
    { name: 'Windows 10/11 (x64)', ext: '.exe / .msi', icon: <Monitor className="w-4 h-4" /> },
    { name: 'Linux (.AppImage / .deb)', ext: '.AppImage', icon: <Terminal className="w-4 h-4" /> },
    { name: 'Android Companion', ext: '.apk', icon: <Smartphone className="w-4 h-4" /> },
    { name: 'iOS Companion', ext: 'TestFlight', icon: <Smartphone className="w-4 h-4" /> },
  ];

  return (
    <div className="relative inline-flex flex-col sm:flex-row items-center gap-2">
      <a
        href={downloadInfo.downloadUrl}
        className="inline-flex items-center justify-center px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-volt-400 dark:text-obsidian-950 font-bold text-sm tracking-wide shadow-sm dark:shadow-volt dark:hover:bg-volt-300 active:scale-95 transition-all gap-2.5 select-none"
      >
        <Download className="w-4 h-4" />
        <span>{downloadInfo.label}</span>
      </a>

      <button
        onClick={() => setIsOpenMenu(!isOpenMenu)}
        className="px-3 py-3.5 rounded-2xl bg-white/90 hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:text-white dark:border-white/10 flex items-center justify-center transition-colors cursor-pointer"
        title="Other platforms"
      >
        <ChevronDown className="w-4 h-4" />
      </button>

      {isOpenMenu && (
        <div className="absolute top-full left-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#0c101c] p-2 z-50 shadow-2xl border border-slate-200 dark:border-white/10 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 px-3 py-1">
            All Installers & Platforms
          </div>
          {otherPlatforms.map((plat) => (
            <a
              key={plat.name}
              href="https://github.com/voltzity/voltzity/releases/latest"
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                {plat.icon}
                <span>{plat.name}</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{plat.ext}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
