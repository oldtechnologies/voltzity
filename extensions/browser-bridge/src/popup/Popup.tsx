import React, { useState, useEffect, useCallback } from 'react';
import { GlassCard, GlassButton, StatusIndicator } from '@voltzity/ui';
import { Shield, RefreshCw } from 'lucide-react';

export const Popup: React.FC = () => {
  const [discardedTabs, setDiscardedTabs] = useState(0);
  const [totalTabs, setTotalTabs] = useState(0);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const refreshTabCounts = useCallback(async () => {
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    try {
      const tabs = await chrome.tabs.query({});
      setTotalTabs(tabs.length);
      setDiscardedTabs(tabs.filter((t) => Boolean(t.discarded)).length);
    } catch {
      // Ignore outside browser extension runtime
    }
  }, []);

  useEffect(() => {
    refreshTabCounts();
  }, [refreshTabCounts]);

  const handleDiscardNow = async () => {
    setIsDiscarding(true);
    try {
      if (typeof chrome !== 'undefined' && chrome.tabs?.query && chrome.tabs?.discard) {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.id !== undefined && !tab.active && !tab.pinned && !tab.audible && !tab.discarded) {
            await chrome.tabs.discard(tab.id).catch(() => {});
          }
        }
        await refreshTabCounts();
      }
    } finally {
      setIsDiscarding(false);
    }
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
        <StatusIndicator status="online" label="Active" />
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
            Total Open Tabs
          </span>
          <span className="text-2xl font-extrabold text-volt-400">
            {totalTabs}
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
