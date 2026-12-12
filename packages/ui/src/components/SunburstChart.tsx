import React, { useState, useMemo } from 'react';
import { formatBytes } from '../utils/formatters';
import { motion } from 'framer-motion';
import { ChevronRight, Folder, File, ArrowLeft, HardDrive } from 'lucide-react';

/**
 * Node structure for the Sunburst visualizer.
 */
export interface SunburstDataNode {
  /** Node display name. */
  name: string;
  /** Filesystem path. */
  path: string;
  /** Size in bytes. */
  size_bytes: number;
  /** Whether node is a folder. */
  is_directory: boolean;
  /** Nested children. */
  children?: SunburstDataNode[];
}

/**
 * Props for the SunburstChart component.
 */
export interface SunburstChartProps {
  /** Root hierarchical storage node. */
  data: SunburstDataNode;
  /** Optional callback when a node is clicked. */
  onSelectNode?: (node: SunburstDataNode) => void;
  /** Chart diameter in pixels (defaults to 320). */
  size?: number;
}



/** High-contrast palette for concentric sectors with dark-glow aesthetics. */
const SECTOR_PALETTE = [
  '#D4FF00', // Signature Electric Volt
  '#38bdf8', // Sky Blue
  '#a855f7', // Purple
  '#f43f5e', // Rose
  '#10b981', // Emerald
  '#fb923c', // Orange
  '#6366f1', // Indigo
  '#eab308', // Amber
];

/**
 * World-class interactive storage Sunburst map with radial disk visualizer and itemized inspector.
 *
 * @param props - Component configuration properties.
 * @returns Radial storage map and breakdown table.
 */
export const SunburstChart: React.FC<SunburstChartProps> = ({
  data,
  onSelectNode,
  size = 320,
}) => {
  /** History stack for breadcrumb drill-down */
  const [navStack, setNavStack] = useState<SunburstDataNode[]>([data]);
  /** Currently hovered node for tooltip inspection */
  const [hoveredNode, setHoveredNode] = useState<SunburstDataNode | null>(null);

  // Reset drill-down stack whenever the root data tree updates
  React.useEffect(() => {
    setNavStack([data]);
    setHoveredNode(null);
  }, [data]);

  /** Active parent node currently centered in view */
  const currentNode = navStack[navStack.length - 1] ?? data;

  /** Total size of the active node */
  const currentTotalSize = currentNode.size_bytes || 1;

  /** Center coordinate of the SVG viewport */
  const center = size / 2;
  /** Inner hub radius */
  const innerRadius = size * 0.22;
  /** Outer sector ring radius */
  const outerRadius = size * 0.44;

  /** Calculates radial sectors and precomputes SVG arc path strings */
  const sectors = useMemo(() => {
    const children = currentNode.children || [];
    let cumulativeAngle = 0;

    return children.map((child, index) => {
      const percentage = (child.size_bytes / currentTotalSize) * 100;
      const angle = (child.size_bytes / currentTotalSize) * 360;
      const startAngle = cumulativeAngle;
      cumulativeAngle += angle;

      const startRad = ((startAngle - 90) * Math.PI) / 180;
      const endRad = ((cumulativeAngle - 90) * Math.PI) / 180;

      const x1 = center + innerRadius * Math.cos(startRad);
      const y1 = center + innerRadius * Math.sin(startRad);
      const x2 = center + outerRadius * Math.cos(startRad);
      const y2 = center + outerRadius * Math.sin(startRad);
      const x3 = center + outerRadius * Math.cos(endRad);
      const y3 = center + outerRadius * Math.sin(endRad);
      const x4 = center + innerRadius * Math.cos(endRad);
      const y4 = center + innerRadius * Math.sin(endRad);

      const largeArcFlag = angle > 180 ? 1 : 0;
      const pathD = [
        `M ${x1} ${y1}`,
        `L ${x2} ${y2}`,
        `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x3} ${y3}`,
        `L ${x4} ${y4}`,
        `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x1} ${y1}`,
        'Z',
      ].join(' ');

      const color = SECTOR_PALETTE[index % SECTOR_PALETTE.length];

      return {
        node: child,
        startAngle,
        endAngle: cumulativeAngle,
        angle,
        percentage,
        color,
        pathD,
      };
    });
  }, [currentNode, currentTotalSize, center, innerRadius, outerRadius]);

  /** Handles sector click drill-down */
  const handleSectorClick = (node: SunburstDataNode) => {
    if (node.is_directory && node.children && node.children.length > 0) {
      setNavStack((prev) => [...prev, node]);
    }
    if (onSelectNode) {
      onSelectNode(node);
    }
  };

  /** Navigates back up one level */
  const handlePopLevel = () => {
    if (navStack.length > 1) {
      setNavStack((prev) => prev.slice(0, -1));
    }
  };

  const displayNode = hoveredNode || currentNode;

  return (
    <div className="flex flex-col w-full space-y-5">
      {/* Sleek Breadcrumb Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {navStack.length > 1 && (
          <button
            onClick={handlePopLevel}
            aria-label="Back up one level"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors mr-1 flex items-center gap-1 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Up</span>
          </button>
        )}
        {navStack.map((item, idx) => (
          <React.Fragment key={item.path || idx}>
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
            <button
              onClick={() => setNavStack(navStack.slice(0, idx + 1))}
              className={`px-2.5 py-1 rounded-lg text-xs transition-colors flex items-center gap-1.5 ${
                idx === navStack.length - 1
                  ? 'bg-volt-400/15 text-volt-400 font-bold border border-volt-400/30 shadow-volt'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Folder className="w-3 h-3" />
              <span className="truncate max-w-[120px]">{item.name || 'Root'}</span>
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* Main Split Layout: Radial Chart + Detailed Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Radial Disk View */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              {/* Outer Ring Sectors */}
              {sectors.map((sector, i) => {
                const isHovered = hoveredNode?.path === sector.node.path;

                return (
                  <motion.path
                    key={`${sector.node.path}-${i}`}
                    data-testid="sunburst-sector"
                    d={sector.pathD}
                    fill={sector.color}
                    fillOpacity={isHovered ? 0.95 : 0.8}
                    stroke="#080b12"
                    strokeWidth="2"
                    onMouseEnter={() => setHoveredNode(sector.node)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => handleSectorClick(sector.node)}
                    className="cursor-pointer transition-all duration-150"
                  />
                );
              })}

              {/* Central Hub Button */}
              <circle
                cx={center}
                cy={center}
                r={innerRadius - 3}
                fill="#0c111c"
                stroke={hoveredNode ? '#D4FF00' : 'rgba(255, 255, 255, 0.12)'}
                strokeWidth="1.5"
                onClick={handlePopLevel}
                className="cursor-pointer transition-colors"
              />
            </svg>

            {/* Central Hub Readout */}
            <div
              className="absolute pointer-events-none flex flex-col items-center justify-center text-center p-3"
              style={{ width: (innerRadius - 3) * 2, height: (innerRadius - 3) * 2 }}
            >
              <HardDrive className="w-3.5 h-3.5 text-slate-400 mb-0.5" />
              <span className="text-xs font-bold text-white truncate max-w-[100px]">
                {displayNode.name}
              </span>
              <span className="text-xs font-extrabold text-volt-400 mt-0.5">
                {formatBytes(displayNode.size_bytes)}
              </span>
              {hoveredNode && (
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {((hoveredNode.size_bytes / currentTotalSize) * 100).toFixed(0)}% of total
                </span>
              )}
            </div>
          </div>
          <span className="text-[11px] text-slate-500 mt-2">
            Click any sector to explore subfolders
          </span>
        </div>

        {/* Itemized Directory Breakdown Inspector */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs text-slate-400 font-semibold">
            <span>Folder / File</span>
            <div className="flex items-center gap-6">
              <span>Proportion</span>
              <span className="w-16 text-right">Size</span>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
            {sectors.map((sector) => {
              const isHovered = hoveredNode?.path === sector.node.path;
              return (
                <div
                  key={sector.node.path}
                  onMouseEnter={() => setHoveredNode(sector.node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => handleSectorClick(sector.node)}
                  className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer border transition-all ${
                    isHovered
                      ? 'bg-white/10 border-white/20'
                      : 'bg-white/[0.02] border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: sector.color }}
                    />
                    {sector.node.is_directory ? (
                      <Folder className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <File className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span className="text-xs font-semibold text-white truncate max-w-[180px] sm:max-w-[240px]">
                      {sector.node.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    {/* Visual Percentage Progress Bar */}
                    <div className="w-20 sm:w-28 h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(sector.percentage, 4)}%`,
                          backgroundColor: sector.color,
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-200 w-16 text-right">
                      {formatBytes(sector.node.size_bytes)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
