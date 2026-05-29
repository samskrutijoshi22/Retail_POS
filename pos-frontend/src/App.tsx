import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { AppRouter } from './router';
import { useAuthStore } from '@/store/auth.store';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

// ── React Query client config ──────────────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: unknown) => {
        // Don't retry on 401/403/404
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403 || status === 404) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

// ── Network listener (inner component so hooks work) ──────────────────────
const NetworkWatcher: React.FC = () => {
  useNetworkStatus();
  return null;
};

// ── Auth hydration on mount ────────────────────────────────────────────────
const AuthHydrator: React.FC = () => {
  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => { hydrate(); }, [hydrate]);
  return null;
};

// ── Root App ───────────────────────────────────────────────────────────────
const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthHydrator />
      <NetworkWatcher />
      <AppRouter />

      {/* Global toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1e293b',
            color:      '#f1f5f9',
            border:     '1px solid #334155',
            borderRadius: '12px',
            fontSize:   '14px',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#f1f5f9' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' },
            duration: 4000,
          },
        }}
      />
    </BrowserRouter>

    {/* Dev tools — only in development */}
    {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
  </QueryClientProvider>
);

export default App;