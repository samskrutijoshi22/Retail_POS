import api from './client';
import { AuthResponse, LoginPayload, RegisterPayload, User } from '@/types';

export const authApi = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  getMe: async (): Promise<{ success: boolean; user: User }> => {
    const { data } = await api.get('/auth/me');
    return data;
  },

  getAllUsers: async (): Promise<{ success: boolean; count: number; data: User[] }> => {
    const { data } = await api.get('/auth/users');
    return data;
  },

  deactivateUser: async (id: string): Promise<{ success: boolean; data: User }> => {
    const { data } = await api.patch(`/auth/users/${id}/deactivate`);
    return data;
  },
};