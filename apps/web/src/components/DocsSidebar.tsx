import React, { useEffect, useState } from 'react';

export interface DocsNavItem {
  id: string;
  label: string;
}

interface DocsSidebarProps {
  items: readonly DocsNavItem[];
}

/**
 * Sticky left documentation index matching the Sifony / Locution spec.
 */
export const DocsSidebar: React.FC<DocsSidebarProps> = ({ items }) => {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-90px 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [items]);

  return (
    <aside className="docs-sidebar" aria-label="Documentation contents">
      <p className="docs-sidebar__label">Contents</p>
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          onClick={() => setActiveId(item.id)}
          className={`docs-sidebar__link ${
            activeId === item.id ? 'docs-sidebar__link--active' : ''
          }`}
        >
          {item.label}
        </a>
      ))}
    </aside>
  );
};
