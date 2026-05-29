// src/api/dashboard.api.ts  — NEW file, add to src/api/

import api from './client';
import { DashboardStats } from '@/types';

export const dashboardApi = {
  getStats: async (): Promise<{ success: boolean; data: DashboardStats }> => {
    const { data } = await api.get('/orders/stats/summary');
    return data;
  },
};