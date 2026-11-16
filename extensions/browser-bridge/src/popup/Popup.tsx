import React, { useState } from 'react';
import { GlassCard, GlassButton, StatusIndicator } from '@voltzity/ui';
import { Shield, RefreshCw } from 'lucide-react';

export const Popup: React.FC = () => {
  const [discardedTabs, setDiscardedTabs] = useState(12);
  const [freedMb, setFreedMb] = useState(1240);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const handleDiscardNow = () => {
    setIsDiscarding(true);
    setTimeout(() => {
      setDiscardedTabs((prev) => prev + 5);
      setFreedMb((prev) => prev + 520);
      setIsDiscarding(false);
    }, 800);
  };

  return (
    <div className="p-4 space-y-3 bg-[#06080a] text-white">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-volt-400 flex items-center justify-center font-black text-black text-xs shadow-volt">
            V
          </div>
          <span className="font-bold text-xs tracking-wide">Voltzity Tab Bridge</span>
        </div>
        <StatusIndicator status="online" label="Connected" />
      </div>

      {/* Metrics Card */}
      <GlassCard glow="volt" className="p-4 flex justify-between items-center">
        <div>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
            Tabs Discarded
          </span>
          <span className="text-2xl font-extrabold text-white">{discardedTabs}</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
            Memory Freed
          </span>
          <span className="text-2xl font-extrabold text-volt-400">
            {(freedMb / 1024).toFixed(2)} GB
          </span>
        </div>
      </GlassCard>

      {/* Action Button */}
      <GlassButton
        variant="volt"
        size="sm"
        className="w-full"
        icon={<RefreshCw className={`w-3.5 h-3.5 ${isDiscarding ? 'animate-spin' : ''}`} />}
        onClick={handleDiscardNow}
        disabled={isDiscarding}
      >
        {isDiscarding ? 'Discarding Tabs...' : 'Discard Idle Tabs Now'}
      </GlassButton>

      {/* Safety Policy */}
      <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-[10px] text-slate-400 flex items-center gap-2">
        <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Audio playback & pinned tabs are automatically protected.</span>
      </div>
    </div>
  );
};
