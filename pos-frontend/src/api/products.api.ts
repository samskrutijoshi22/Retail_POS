import api from './client';
import {
  ApiResponse,
  PaginatedResponse,
  Product,
  ProductCreatePayload,
  ProductFilters,
  InventoryRecord,
} from '@/types';

export const productsApi = {
  getAll: async (filters: ProductFilters = {}): Promise<PaginatedResponse<Product>> => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.append(k, String(v));
    });
    const { data } = await api.get<PaginatedResponse<Product>>(`/products?${params}`);
    return data;
  },

  getById: async (id: string): Promise<ApiResponse<Product>> => {
    const { data } = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return data;
  },

  getBySku: async (sku: string): Promise<Product | null> => {
    try {
      const res = await productsApi.getAll({ search: sku, limit: 1 });
      const found = res.data.find((p) => p.sku === sku.toUpperCase());
      return found ?? null;
    } catch {
      return null;
    }
  },

  create: async (payload: ProductCreatePayload): Promise<ApiResponse<Product>> => {
    const { data } = await api.post<ApiResponse<Product>>('/products', payload);
    return data;
  },

  update: async (id: string, payload: Partial<ProductCreatePayload>): Promise<ApiResponse<Product>> => {
    const { data } = await api.put<ApiResponse<Product>>(`/products/${id}`, payload);
    return data;
  },

  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },

  updateStock: async (
    id: string,
    quantity: number,
    lowStockThreshold?: number
  ): Promise<ApiResponse<InventoryRecord>> => {
    const { data } = await api.patch<ApiResponse<InventoryRecord>>(`/products/${id}/stock`, {
      quantity,
      ...(lowStockThreshold !== undefined && { lowStockThreshold }),
    });
    return data;
  },

  getLowStock: async (): Promise<{ success: boolean; count: number; data: InventoryRecord[] }> => {
    const { data } = await api.get('/products/inventory/low-stock');
    return data;
  },

  getCategories: async (): Promise<string[]> => {
    // Derive categories from first page of products
    const res = await productsApi.getAll({ limit: 100 });
    const cats = [...new Set(res.data.map((p) => p.category))].sort();
    return cats;
  },
};