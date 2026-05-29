import { useEffect } from 'react';
import { useNetworkStore } from '@/store/network.store';

export const useNetworkStatus = () => {
  const { isOnline, setOnline, syncOfflineQueue } = useNetworkStore();

  useEffect(() => {
    const handleOnline  = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online',  handleOnline);
    window.addEventListener('offline', handleOffline);

    // Try to sync on mount if online
    if (navigator.onLine) {
      syncOfflineQueue();
    }

    return () => {
      window.removeEventListener('online',  handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline, syncOfflineQueue]);

  return { isOnline };
};