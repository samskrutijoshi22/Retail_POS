import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useNetworkStore } from '@/store/network.store';

export const NetworkStatus: React.FC = () => {
  const { isOnline, isSyncing, pendingCount } = useNetworkStore();

  return (
    <AnimatePresence>
      {(!isOnline || pendingCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={`
            flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
            ${isOnline
              ? 'bg-amber-900/50 text-amber-400 border border-amber-700'
              : 'bg-red-900/50 text-red-400 border border-red-700'}
          `}
        >
          {isOnline ? (
            isSyncing ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : (
              <Wifi size={12} />
            )
          ) : (
            <WifiOff size={12} />
          )}
          {isOnline
            ? isSyncing
              ? 'Syncing...'
              : `${pendingCount} pending`
            : 'Offline'}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// ── Inline status dot ──────────────────────────────────────────────────────
export const OnlineDot: React.FC = () => {
  const isOnline = useNetworkStore((s) => s.isOnline);
  return (
    <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-red-400'}`} />
  );
};