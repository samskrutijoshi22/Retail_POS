import React, { useState } from 'react';
import { 
  ShoppingCart, 
  Search, 
  Package, 
  User as UserIcon, 
  CreditCard, 
  Trash2, 
  Plus, 
  Minus,
  Settings,
  LogOut
} from 'lucide-react';
import { useCartStore } from './store/useCartStore';
import { Product } from './types';

// Mock data for demonstration
const MOCK_PRODUCTS: Product[] = [
  { _id: '1', name: 'Premium Coffee Beans', sku: 'COF-001', price: 25.00, category: 'Beverages', stock: 50 },
  { _id: '2', name: 'Organic Green Tea', sku: 'TEA-002', price: 18.50, category: 'Beverages', stock: 120 },
  { _id: '3', name: 'Dark Chocolate 70%', sku: 'CHO-003', price: 5.99, category: 'Snacks', stock: 200 },
  { _id: '4', name: 'Fresh Croissant', sku: 'BAK-004', price: 3.50, category: 'Bakery', stock: 30 },
  { _id: '5', name: 'Vanilla Syrup 750ml', sku: 'SYR-005', price: 12.00, category: 'Beverages', stock: 15 },
  { _id: '6', name: 'Reusable Cup', sku: 'ACC-006', price: 15.00, category: 'Accessories', stock: 45 },
];

const App: React.FC = () => {
  const { items, addItem, removeItem, updateQuantity, totalAmount, discount, finalAmount, clearCart } = useCartStore();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = MOCK_PRODUCTS.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0f172a] text-slate-100">
      {/* Sidebar Navigation */}
      <nav className="w-full md:w-20 bg-[#1e293b] border-r border-slate-800 flex flex-col items-center py-8 gap-8">
        <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <ShoppingCart size={24} />
        </div>
        <div className="flex flex-col gap-6 mt-12 flex-1">
          <button className="text-slate-400 hover:text-indigo-400 transition-colors"><Package size={24} /></button>
          <button className="text-slate-400 hover:text-indigo-400 transition-colors"><UserIcon size={24} /></button>
          <button className="text-slate-400 hover:text-indigo-400 transition-colors"><Settings size={24} /></button>
        </div>
        <button className="text-slate-500 hover:text-rose-400 transition-colors"><LogOut size={24} /></button>
      </nav>

      {/* Main Content: Product Selection */}
      <main className="flex-1 flex flex-col p-6 overflow-hidden">
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">POS Terminal</h1>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search products or scan barcode..." 
              className="w-full bg-[#1e293b] border border-slate-700 rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-indigo-500 transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto pr-2">
          {filteredProducts.map((product) => (
            <button 
              key={product._id}
              onClick={() => addItem(product)}
              className="group bg-[#1e293b] border border-slate-800 rounded-xl p-4 text-left hover:border-indigo-500/50 hover:bg-[#253249] transition-all duration-200"
            >
              <div className="flex justify-between items-start mb-4">
                <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">{product.sku}</span>
                <span className="text-xs text-slate-500">{product.category}</span>
              </div>
              <h3 className="font-semibold mb-1 group-hover:text-indigo-300 transition-colors">{product.name}</h3>
              <div className="flex justify-between items-end mt-4">
                <span className="text-lg font-bold">${product.price.toFixed(2)}</span>
                <span className={`text-xs ${product.stock < 20 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {product.stock} in stock
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>

      {/* Right Sidebar: Cart */}
      <aside className="w-full md:w-[400px] bg-[#1e293b] border-l border-slate-800 flex flex-col">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ShoppingCart size={20} className="text-indigo-400" />
            Current Order
          </h2>
          <button 
            onClick={clearCart}
            className="text-slate-500 hover:text-rose-400 p-2 rounded-lg hover:bg-rose-500/10 transition-all"
          >
            <Trash2 size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-4 opacity-50">
              <ShoppingCart size={48} />
              <p>Your cart is empty</p>
            </div>
          ) : (
            items.map((item) => (
              <div key={item._id} className="bg-[#0f172a] rounded-lg p-3 flex gap-3 animate-fade-in">
                <div className="flex-1">
                  <h4 className="font-medium text-sm truncate">{item.name}</h4>
                  <p className="text-xs text-slate-500">${item.price.toFixed(2)} / unit</p>
                  <div className="flex items-center gap-2 mt-2">
                    <button 
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center hover:bg-slate-700"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="text-sm font-mono w-6 text-center">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center hover:bg-slate-700"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="text-right flex flex-col justify-between">
                  <span className="font-bold text-indigo-300">${item.subtotal.toFixed(2)}</span>
                  <button 
                    onClick={() => removeItem(item._id)}
                    className="text-slate-600 hover:text-rose-500 ml-auto"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-[#162031] border-t border-slate-800 space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span>${totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Discount</span>
              <span className="text-rose-400">-${discount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-700">
              <span>Total</span>
              <span className="text-emerald-400">${finalAmount.toFixed(2)}</span>
            </div>
          </div>

          <button className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-indigo-500/20 transition-all active:scale-[0.98]">
            <CreditCard size={20} />
            PROCESS PAYMENT
          </button>
        </div>
      </aside>
    </div>
  );
};

export default App;
