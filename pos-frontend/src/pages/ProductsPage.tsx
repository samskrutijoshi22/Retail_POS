import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Edit2, Trash2, Package } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/api/products.api';
import { Product, ProductCreatePayload } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input, Badge, Skeleton, EmptyState, Card } from '@/components/ui';
import { formatCurrency } from '@/utils/cart.utils';
import { PRODUCTS_KEY } from '@/hooks/useProducts';
import toast from 'react-hot-toast';

// ── Simple product form modal ──────────────────────────────────────────────
interface ProductFormProps {
  product?: Product;
  onClose:  () => void;
}

const ProductForm: React.FC<ProductFormProps> = ({ product, onClose }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState<ProductCreatePayload>({
    name:         product?.name         ?? '',
    sku:          product?.sku          ?? '',
    description:  product?.description  ?? '',
    price:        product?.price        ?? 0,
    category:     product?.category     ?? '',
    initialStock: product?.stock        ?? 0,
  });

  const createMutation = useMutation({
    mutationFn: productsApi.create,
    onSuccess: () => {
      toast.success('Product created.');
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
      onClose();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProductCreatePayload> }) =>
      productsApi.update(id, data),
    onSuccess: () => {
      toast.success('Product updated.');
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
      onClose();
    },
  });

  const isLoading = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (product) {
      updateMutation.mutate({ id: product._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface-800 border border-surface-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl"
      >
        <h2 className="text-white font-bold text-lg mb-5">
          {product ? 'Edit Product' : 'New Product'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Input
                label="Product Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <Input
              label="SKU"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value.toUpperCase() }))}
              disabled={!!product}
              required
            />
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              required
            />
            <Input
              label="Price (₹)"
              type="number"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
              required
            />
            {!product && (
              <Input
                label="Initial Stock"
                type="number"
                min={0}
                value={form.initialStock}
                onChange={(e) =>
                  setForm((f) => ({ ...f, initialStock: parseInt(e.target.value) || 0 }))
                }
              />
            )}
            <div className="col-span-2">
              <Input
                label="Description (optional)"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="ghost" fullWidth onClick={onClose} type="button">Cancel</Button>
            <Button fullWidth loading={isLoading} type="submit">
              {product ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ── Products page ──────────────────────────────────────────────────────────
export const ProductsPage: React.FC = () => {
  const [search,  setSearch]  = useState('');
  const [forming, setForming] = useState(false);
  const [editing, setEditing] = useState<Product | undefined>();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: [PRODUCTS_KEY, { search }],
    queryFn:  () => productsApi.getAll({ search, limit: 50 }),
    staleTime: 30_000,
  });

  const deleteMutation = useMutation({
    mutationFn: productsApi.delete,
    onSuccess: () => {
      toast.success('Product deactivated.');
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
    },
  });

  const products = data?.data ?? [];

  return (
    <div className="h-full flex flex-col p-6 gap-5 overflow-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-white text-xl font-bold">Products</h1>
          <p className="text-surface-400 text-sm">{data?.pagination.total ?? 0} total products</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setForming(true)}>
          New Product
        </Button>
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Search products..."
          icon={<Search size={15} />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-700 bg-surface-900/50">
                {['Name', 'SKU', 'Category', 'Price', 'Stock', 'Status', ''].map((h) => (
                  <th key={h} className="text-left text-surface-400 font-medium px-4 py-3 text-xs uppercase">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                : products.map((p) => (
                    <motion.tr
                      key={p._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-700/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-white font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-surface-400 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3">
                        <Badge>{p.category}</Badge>
                      </td>
                      <td className="px-4 py-3 text-brand-400 font-semibold">
                        {formatCurrency(p.price)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${p.stock <= 10 ? 'text-amber-400' : 'text-white'}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.isActive ? 'success' : 'danger'}>
                          {p.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditing(p)}
                            className="text-surface-400 hover:text-brand-400 transition-colors"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Deactivate "${p.name}"?`))
                                deleteMutation.mutate(p._id);
                            }}
                            className="text-surface-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
            </tbody>
          </table>

          {!isLoading && products.length === 0 && (
            <EmptyState
              icon={<Package size={40} />}
              title="No products found"
              subtitle="Create your first product to get started"
              action={
                <Button icon={<Plus size={16} />} onClick={() => setForming(true)}>
                  Add Product
                </Button>
              }
            />
          )}
        </div>
      </Card>

      {/* Modals */}
      {(forming || editing) && (
        <ProductForm
          product={editing}
          onClose={() => { setForming(false); setEditing(undefined); }}
        />
      )}
    </div>
  );
};