import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback, useRef } from 'react';
import { productsApi } from '@/api/products.api';
import { ProductFilters } from '@/types';

export const PRODUCTS_KEY = 'products';

// ── Debounce hook ──────────────────────────────────────────────────────────
export const useDebounce = <T>(value: T, delay = 300): T => {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const set = useCallback(
    (v: T) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDebounced(v), delay);
    },
    [delay]
  );
  // Trigger on value change
  useState(() => { set(value); });
  return debounced;
};

// ── Products list with filters ─────────────────────────────────────────────
export const useProducts = (filters: ProductFilters = {}) => {
  return useQuery({
    queryKey: [PRODUCTS_KEY, filters],
    queryFn:  () => productsApi.getAll(filters),
    staleTime: 30_000,      // 30s — products don't change that fast
    gcTime:    5 * 60_000,  // 5 min cache
    placeholderData: (prev) => prev, // keep old data while loading new page
  });
};

// ── Single product ─────────────────────────────────────────────────────────
export const useProduct = (id: string) =>
  useQuery({
    queryKey: [PRODUCTS_KEY, id],
    queryFn:  () => productsApi.getById(id),
    enabled:  !!id,
    staleTime: 60_000,
  });

// ── Low stock products ─────────────────────────────────────────────────────
export const useLowStock = () =>
  useQuery({
    queryKey: [PRODUCTS_KEY, 'low-stock'],
    queryFn:  productsApi.getLowStock,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000, // auto-refresh every 2 min
  });

// ── Categories ─────────────────────────────────────────────────────────────
export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn:  productsApi.getCategories,
    staleTime: 5 * 60_000,
  });

// ── Invalidate products cache ──────────────────────────────────────────────
export const useInvalidateProducts = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
};

// ── POS product search state ───────────────────────────────────────────────
export const usePosSearch = () => {
  const [rawSearch,   setRawSearch]   = useState('');
  const [category,    setCategory]    = useState('');
  const [page,        setPage]        = useState(1);

  // Debounce search input 350ms
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const handleSearchChange = useCallback((value: string) => {
    setRawSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPage(1);
    }, 350);
  }, []);

  const handleCategoryChange = useCallback((cat: string) => {
    setCategory(cat);
    setPage(1);
  }, []);

  const filters: ProductFilters = {
    search:   debouncedSearch || undefined,
    category: category        || undefined,
    page,
    limit: 20,
  };

  const query = useProducts(filters);

  return {
    rawSearch,
    category,
    page,
    setPage,
    handleSearchChange,
    handleCategoryChange,
    ...query,
  };
};