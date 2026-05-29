// src/api/orders.api.ts  — UPDATED (replace your existing file)

import api from './client';
import { ApiResponse, CreateOrderPayload, Order, PaginatedResponse } from '@/types';

export const ordersApi = {
  create: async (payload: CreateOrderPayload): Promise<ApiResponse<Order>> => {
    const { data } = await api.post<ApiResponse<Order>>('/orders', payload);
    return data;
  },

  getAll: async (
    page    = 1,
    limit   = 20,
    filters: { status?: string; paymentMethod?: string } = {}
  ): Promise<PaginatedResponse<Order>> => {
    const params = new URLSearchParams({
      page:  String(page),
      limit: String(limit),
    });
    if (filters.status)        params.append('status',        filters.status);
    if (filters.paymentMethod) params.append('paymentMethod', filters.paymentMethod);

    const { data } = await api.get<PaginatedResponse<Order>>(`/orders?${params}`);
    return data;
  },

  getById: async (id: string): Promise<ApiResponse<Order>> => {
    const { data } = await api.get<ApiResponse<Order>>(`/orders/${id}`);
    return data;
  },
};