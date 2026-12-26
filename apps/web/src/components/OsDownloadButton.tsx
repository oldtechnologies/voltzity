import React, { useEffect, useState } from 'react';
import { Download, ChevronDown, Apple, Monitor, Smartphone, Terminal } from 'lucide-react';
import { detectOs, detectOsAsync, OsDownloadInfo } from '../utils/osDetector';
import { SITE_CONFIG } from '../config/site';

const OTHER_PLATFORMS = [
  { name: 'macOS (Apple Silicon)', ext: '.dmg', icon: Apple },
  { name: 'macOS (Intel)', ext: '.dmg', icon: Apple },
  { name: 'Windows 10/11 (x64)', ext: '.exe / .msi', icon: Monitor },
  { name: 'Linux (.AppImage / .deb)', ext: '.AppImage', icon: Terminal },
  { name: 'Android Companion', ext: '.apk', icon: Smartphone },
  { name: 'iOS Companion', ext: 'Coming soon', icon: Smartphone },
] as const;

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

  return (
    <div className="download-group">
      <a href={downloadInfo.downloadUrl} className="primary-btn primary-btn--contained">
        <Download size={16} />
        <span>{downloadInfo.label}</span>
      </a>

      <button
        type="button"
        onClick={() => setIsOpenMenu((prev) => !prev)}
        className="icon-btn"
        aria-label="Other platforms"
        title="Other platforms"
      >
        <ChevronDown size={16} />
      </button>

      {isOpenMenu && (
        <div className="download-menu">
          <div className="download-menu__label">All Installers &amp; Platforms</div>
          {OTHER_PLATFORMS.map(({ name, ext, icon: Icon }) => (
            <a
              key={name}
              href={SITE_CONFIG.latestReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="download-menu__item"
            >
              <span className="download-menu__item-left">
                <Icon size={15} />
                <span>{name}</span>
              </span>
              <span className="download-menu__ext">{ext}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
