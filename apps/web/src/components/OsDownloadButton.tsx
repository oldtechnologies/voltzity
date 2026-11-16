import React, { useState, useEffect } from 'react';
import { GlassButton } from '@voltzity/ui';
import { Download, ChevronDown, Apple, Monitor, Smartphone, Terminal } from 'lucide-react';
import { detectOs, OsDownloadInfo } from '../utils/osDetector';

export const OsDownloadButton: React.FC = () => {
  const [downloadInfo, setDownloadInfo] = useState<OsDownloadInfo>({
    os: 'macOS',
    arch: 'arm64',
    label: 'Download for macOS',
    fileName: 'Voltzity_1.0.0_aarch64.dmg',
    downloadUrl: 'https://github.com/voltzity/voltzity/releases/latest',
  });

  const [isOpenMenu, setIsOpenMenu] = useState(false);

  useEffect(() => {
    setDownloadInfo(detectOs());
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
        className="inline-flex items-center justify-center px-6 py-3.5 rounded-2xl bg-volt-400 text-obsidian-950 font-bold text-sm tracking-wide shadow-volt hover:bg-volt-300 active:scale-95 transition-all gap-2.5 select-none"
      >
        <Download className="w-4 h-4" />
        <span>{downloadInfo.label}</span>
      </a>

      <button
        onClick={() => setIsOpenMenu(!isOpenMenu)}
        className="px-3 py-3.5 rounded-2xl glass-pill text-slate-300 hover:text-white flex items-center justify-center transition-colors"
        title="Other platforms"
      >
        <ChevronDown className="w-4 h-4" />
      </button>

      {isOpenMenu && (
        <div className="absolute top-full left-0 mt-2 w-64 rounded-2xl glass-panel p-2 z-50 shadow-2xl border border-white/10 space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-3 py-1">
            All Installers & Platforms
          </div>
          {otherPlatforms.map((plat) => (
            <a
              key={plat.name}
              href="https://github.com/voltzity/voltzity/releases/latest"
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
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
