import React, { useEffect, useRef, useState } from 'react';
import { Download, ChevronDown, Apple, Monitor, Smartphone, Terminal } from 'lucide-react';
import { detectOs, detectOsAsync, OsDownloadInfo } from '../utils/osDetector';
import { SITE_CONFIG } from '../config/site';

const OTHER_PLATFORMS = [
  { name: 'macOS (Apple Silicon)', ext: '.dmg', icon: Apple },
  { name: 'macOS (Intel)', ext: '.dmg', icon: Apple },
  { name: 'Windows (x64)', ext: '.exe / .msi', icon: Monitor },
  { name: 'Linux (AppImage / deb)', ext: '.AppImage', icon: Terminal },
  { name: 'Android Companion', ext: '.apk', icon: Smartphone },
  { name: 'iOS Companion', ext: 'Coming soon', icon: Smartphone },
] as const;

export const OsDownloadButton: React.FC = () => {
  const [downloadInfo, setDownloadInfo] = useState<OsDownloadInfo>(() => detectOs());
  const [isOpenMenu, setIsOpenMenu] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    detectOsAsync().then((info) => {
      if (active) setDownloadInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpenMenu) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (groupRef.current && !groupRef.current.contains(event.target as Node)) {
        setIsOpenMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpenMenu(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpenMenu]);

  return (
    <div className="download-group" ref={groupRef}>
      <a href={downloadInfo.downloadUrl} className="primary-btn primary-btn--contained download-main-btn">
        <Download size={16} />
        <span>{downloadInfo.label}</span>
      </a>

      <button
        type="button"
        onClick={() => setIsOpenMenu((prev) => !prev)}
        className="icon-btn"
        aria-label="Other platforms"
        aria-expanded={isOpenMenu}
        title="Other platforms"
      >
        <ChevronDown size={16} />
      </button>

      {isOpenMenu && (
        <div className="download-menu" role="menu">
          <div className="download-menu__label">All Installers &amp; Platforms</div>
          {OTHER_PLATFORMS.map(({ name, ext, icon: Icon }) => (
            <a
              key={name}
              href={SITE_CONFIG.latestReleaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              className="download-menu__item"
              onClick={() => setIsOpenMenu(false)}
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
