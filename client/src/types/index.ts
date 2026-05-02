export interface Product {
  _id: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  category: string;
  stock: number;
}

export interface CartItem extends Product {
  quantity: number;
  subtotal: number;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'cashier';
}
