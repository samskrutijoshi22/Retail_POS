import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, LoginPayload } from '@/types';
import { authApi } from '@/api/auth.api';
import toast from 'react-hot-toast';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<boolean>;
  logout: () => void;
  setUser: (user: User) => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:            null,
      token:           null,
      isAuthenticated: false,
      isLoading:       false,

      login: async (payload) => {
        set({ isLoading: true });
        try {
          const res = await authApi.login(payload);
          localStorage.setItem('pos_token', res.token);
          set({
            user:            res.user,
            token:           res.token,
            isAuthenticated: true,
            isLoading:       false,
          });
          toast.success(`Welcome back, ${res.user.name}!`);
          return true;
        } catch {
          set({ isLoading: false });
          return false;
        }
      },

      logout: () => {
        localStorage.removeItem('pos_token');
        localStorage.removeItem('pos_user');
        set({ user: null, token: null, isAuthenticated: false });
        toast.success('Logged out successfully.');
      },

      setUser: (user) => set({ user }),

      // Called on app mount to validate stored token
      hydrate: async () => {
        const token = localStorage.getItem('pos_token');
        if (!token) return;
        try {
          const res = await authApi.getMe();
          set({
            user:            res.user,
            token,
            isAuthenticated: true,
          });
        } catch {
          // Token invalid — clear
          get().logout();
        }
      },
    }),
    {
      name:    'pos_auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);

// Role helpers
export const useIsAdmin    = () => useAuthStore((s) => s.user?.role === 'admin');
export const useIsManager  = () => useAuthStore((s) => s.user?.role === 'manager' || s.user?.role === 'admin');
export const useIsCashier  = () => useAuthStore((s) => !!s.user);