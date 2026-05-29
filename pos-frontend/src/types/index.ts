// src/types/index.ts  — UPDATED: add DashboardStats at the bottom
// Copy the full file, replacing your existing src/types/index.ts

// ── User & Auth ────────────────────────────────────────────────────────────
export type UserRole = 'admin' | 'manager' | 'cashier';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  name: string;
  role?: UserRole;
}

// ── Product ────────────────────────────────────────────────────────────────
export interface Product {
  _id: string;
  name: string;
  sku: string;
  description: string;
  price: number;
  category: string;
  isActive: boolean;
  stock: number;
  lowStockThreshold?: number;
  isLowStock?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCreatePayload {
  name: string;
  sku: string;
  description?: string;
  price: number;
  category: string;
  initialStock?: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

// ── Inventory ──────────────────────────────────────────────────────────────
export interface InventoryRecord {
  _id: string;
  product: Product;
  quantity: number;
  lowStockThreshold: number;
  updatedAt: string;
}

// ── Cart ───────────────────────────────────────────────────────────────────
export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
}

export interface CartTotals {
  subtotal: number;
  globalDiscount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
  itemCount: number;
  savings: number;
}

// ── Order ──────────────────────────────────────────────────────────────────
export type PaymentMethod = 'cash' | 'card' | 'upi' | 'other';
export type OrderStatus   = 'completed' | 'refunded' | 'cancelled';

export interface OrderItem {
  product: string | Product;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  cashier: User | string;
  items: OrderItem[];
  totalAmount: number;
  discount: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  note?: string;
  createdAt: string;
}

export interface CreateOrderPayload {
  items: {
    product: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  totalAmount: number;
  discount: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

// ── Offline Queue ──────────────────────────────────────────────────────────
export interface OfflineTransaction {
  id: string;
  payload: CreateOrderPayload;
  createdAt: string;
  retries: number;
}

// ── API Response wrappers ──────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ApiError {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}

// ── Dashboard Stats  (NEW - Week 4) ───────────────────────────────────────
export interface DailyRevenue {
  _id: string;       // date string "2024-05-14"
  revenue: number;
  orders: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  sku: string;
  revenue: number;
  unitsSold: number;
}

export interface PaymentBreakdown {
  _id: PaymentMethod;
  count: number;
  revenue: number;
}

export interface DashboardStats {
  today: {
    revenue: number;
    orders: number;
    avgOrder: number;
  };
  dailyRevenue: DailyRevenue[];
  topProducts: TopProduct[];
  paymentBreakdown: PaymentBreakdown[];
}

// ── Receipt (NEW - Week 4) ─────────────────────────────────────────────────
export interface ReceiptData {
  order: Order;
  storeName: string;
  storeAddress: string;
  cashierName: string;
  printedAt: string;
}

// ── UI ─────────────────────────────────────────────────────────────────────
export type Theme = 'dark' | 'light';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  fn?: boolean;
  description: string;
  action: () => void;
}