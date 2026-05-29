import React from 'react';
import { motion } from 'framer-motion';
import { Plus, AlertTriangle, Ban } from 'lucide-react';
import { Product } from '@/types';
import { formatCurrency } from '@/utils/cart.utils';
import { Badge } from '@/components/ui';

interface ProductCardProps {
  product:    Product;
  onAdd:      (product: Product) => void;
  isSelected?: boolean;
  cartQty?:   number;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product, onAdd, isSelected = false, cartQty = 0
}) => {
  const outOfStock = product.stock <= 0;
  const isLow      = product.stock <= (product.lowStockThreshold ?? 10) && !outOfStock;
  const atLimit    = cartQty >= product.stock;

  const handleClick = () => {
    if (outOfStock || atLimit) return;
    onAdd(product);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.15 }}
      whileHover={{ scale: outOfStock || atLimit ? 1 : 1.02 }}
      whileTap={{  scale: outOfStock || atLimit ? 1 : 0.98 }}
      onClick={handleClick}
      className={`
        relative flex flex-col gap-2 p-4 rounded-xl border cursor-pointer
        transition-colors duration-150 select-none
        ${isSelected
          ? 'border-brand-500 bg-brand-900/30'
          : 'border-surface-700 bg-surface-800 hover:border-surface-500 hover:bg-surface-750'}
        ${(outOfStock || atLimit) ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {/* Cart quantity bubble */}
      {cartQty > 0 && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-2 -right-2 bg-brand-600 text-white text-xs font-bold
                     w-5 h-5 rounded-full flex items-center justify-center shadow"
        >
          {cartQty}
        </motion.div>
      )}

      {/* Category badge */}
      <Badge variant="default" className="self-start text-[10px]">
        {product.category}
      </Badge>

      {/* Product name */}
      <p className="text-white font-medium text-sm leading-tight line-clamp-2">
        {product.name}
      </p>

      {/* SKU */}
      <p className="text-surface-500 text-xs font-mono">{product.sku}</p>

      {/* Price + stock row */}
      <div className="flex items-end justify-between mt-auto pt-1">
        <span className="text-brand-400 font-bold text-base">
          {formatCurrency(product.price)}
        </span>

        <div className="flex items-center gap-1">
          {outOfStock ? (
            <span className="flex items-center gap-1 text-red-400 text-xs">
              <Ban size={12} /> Out of stock
            </span>
          ) : isLow ? (
            <span className="flex items-center gap-1 text-amber-400 text-xs">
              <AlertTriangle size={12} /> {product.stock} left
            </span>
          ) : (
            <span className="text-surface-400 text-xs">{product.stock} in stock</span>
          )}
        </div>
      </div>

      {/* Add button overlay hint */}
      {!outOfStock && !atLimit && (
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100">
          <Plus size={16} className="text-brand-400" />
        </div>
      )}
    </motion.div>
  );
};