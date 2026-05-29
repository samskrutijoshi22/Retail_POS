import { create } from 'zustand';
import { ordersApi } from '@/api/orders.api';
import { offlineDB } from '@/services/offline.db';
import toast from 'react-hot-toast';

interface NetworkState {
  isOnline:  boolean;
  isSyncing: boolean;
  lastSync:  string | null;
  pendingCount: number;

  setOnline:   (online: boolean) => void;
  syncOfflineQueue: () => Promise<void>;
  setPendingCount: (n: number) => void;
}

export const useNetworkStore = create<NetworkState>((set, get) => ({
  isOnline:     navigator.onLine,
  isSyncing:    false,
  lastSync:     null,
  pendingCount: 0,

  setOnline: (online) => {
    set({ isOnline: online });
    if (online) {
      toast.success('Back online. Syncing transactions...');
      get().syncOfflineQueue();
    } else {
      toast.error('You are offline. Transactions will be queued.', { duration: 4000 });
    }
  },

  setPendingCount: (n) => set({ pendingCount: n }),

  syncOfflineQueue: async () => {
    const { isSyncing } = get();
    if (isSyncing) return;

    const queue = await offlineDB.getAllTransactions();
    if (!queue.length) return;

    set({ isSyncing: true });

    let synced  = 0;
    let failed  = 0;
    const MAX_RETRIES = 3;

    for (const tx of queue) {
      if (tx.retries >= MAX_RETRIES) {
        // Give up — remove from queue after too many failures
        await offlineDB.deleteTransaction(tx.id);
        failed++;
        continue;
      }
      try {
        await ordersApi.create(tx.payload);
        await offlineDB.deleteTransaction(tx.id);
        synced++;
      } catch {
        await offlineDB.updateRetryCount(tx.id, tx.retries + 1);
        failed++;
      }
    }

    const remaining = await offlineDB.getAllTransactions();
    set({
      isSyncing:    false,
      lastSync:     new Date().toISOString(),
      pendingCount: remaining.length,
    });

    if (synced > 0) toast.success(`${synced} offline transaction(s) synced.`);
    if (failed > 0) toast.error(`${failed} transaction(s) failed to sync.`);
  },
}));