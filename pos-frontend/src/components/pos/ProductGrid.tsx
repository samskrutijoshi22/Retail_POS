// src/components/pos/ProductGrid.tsx  — REPLACE your existing file
// Changes: camera barcode scanner modal added, USB scanner hook integrated

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { Product } from '@/types';
import { usePosSearch, useCategories } from '@/hooks/useProducts';
import { useKeyboardBarcodeScanner } from '@/hooks/useBarcodeScanner';
import { ProductCard } from './ProductCard';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { ProductCardSkeleton, EmptyState } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import { productsApi } from '@/api/products.api';
import toast from 'react-hot-toast';

interface ProductGridProps {
  onAddProduct: (product: Product) => void;
  cartItems:    Record<string, number>;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ onAddProduct, cartItems }) => {
  const searchRef    = useRef<HTMLInputElement>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const {
    rawSearch, category, page, setPage,
    handleSearchChange, handleCategoryChange,
    data, isLoading, isFetching,
  } = usePosSearch();

  const { data: categoriesData } = useCategories();
  const categories = categoriesData ?? [];

  // ── Handle barcode scan (camera OR USB keyboard scanner) ─────────────────
  const handleBarcode = useCallback(async (barcode: string) => {
    // Try to find product by exact SKU first
    const product = await productsApi.getBySku(barcode);
    if (product) {
      onAddProduct(product);
      toast.success(`Added: ${product.name}`);
    } else {
      // Fall back to search if SKU not found
      handleSearchChange(barcode);
      toast('No product found for barcode. Showing search results.', { icon: '🔍' });
    }
  }, [onAddProduct, handleSearchChange]);

  // USB / HID keyboard barcode scanner — always listening
  useKeyboardBarcodeScanner({
    onScan:  handleBarcode,
    enabled: !scannerOpen, // pause when camera scanner is open
  });

  // Ctrl+F focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const products   = data?.data        ?? [];
  const pagination = data?.pagination;

  return (
    <div className="flex flex-col h-full gap-3">

      {/* Search bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400"
          />
          <input
            ref={searchRef}
            type="text"
            value={rawSearch}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search products or type SKU… (Ctrl+F)"
            className="
              w-full bg-surface-800 border border-surface-600 text-white
              placeholder-surface-500 rounded-lg pl-9 pr-9 py-2.5 text-sm
              focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
              transition-colors
            "
          />
          {rawSearch && (
            <button
              onClick={() => handleSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400
                         hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Camera scanner button */}
        <button
          title="Open camera barcode scanner"
          onClick={() => setScannerOpen(true)}
          className="px-3 bg-surface-800 border border-surface-600 rounded-lg
                     text-surface-400 hover:text-white hover:border-brand-500
                     hover:bg-brand-600/10 transition-colors"
        >
          <Camera size={18} />
        </button>
      </div>

      {/* Category pills */}
      {categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => handleCategoryChange('')}
            className={`
              flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors
              ${!category
                ? 'bg-brand-600 text-white'
                : 'bg-surface-700 text-surface-300 hover:bg-surface-600'}
            `}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`
                flex-shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors
                ${category === cat
                  ? 'bg-brand-600 text-white'
                  : 'bg-surface-700 text-surface-300 hover:bg-surface-600'}
              `}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Product grid */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Search size={40} />}
            title="No products found"
            subtitle={
              rawSearch
                ? `No results for "${rawSearch}"`
                : 'No products available in this category.'
            }
          />
        ) : (
          <AnimatePresence mode="popLayout">
            <div className={`
              grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 transition-opacity duration-200
              ${isFetching ? 'opacity-70' : ''}
            `}>
              {products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onAdd={onAddProduct}
                  cartQty={cartItems[product._id] ?? 0}
                />
              ))}
            </div>
          </AnimatePresence>
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-surface-700">
          <span className="text-surface-400 text-xs">
            {pagination.total} products · Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost" size="sm"
              icon={<ChevronLeft size={14} />}
              disabled={!pagination.hasPrev}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>
            <Button
              variant="ghost" size="sm"
              iconRight={<ChevronRight size={14} />}
              disabled={!pagination.hasNext}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Camera barcode scanner modal */}
      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcode}
      />
    </div>
  );
};