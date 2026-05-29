import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/api/orders.api';
import { usePosStore } from '@/store/pos.store';
import { useNetworkStore } from '@/store/network.store';
import { OfflineTransaction } from '@/types';
import toast from 'react-hot-toast';
import { PRODUCTS_KEY } from './useProducts';

export const useCheckout = (onSuccess?: () => void) => {
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);

  const { buildOrderPayload, clearCart, addToOfflineQueue } = usePosStore();
  const { isOnline }  = useNetworkStore();
  const queryClient   = useQueryClient();

  const mutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: (res) => {
      toast.success(`Order ${res.data.orderNumber} completed!`);
      clearCart();
      setCheckoutOpen(false);
      // Invalidate products to refresh stock
      queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
      onSuccess?.();
    },
    onError: () => {
      toast.error('Order failed. Please try again.');
    },
  });

  const completeOrder = async () => {
    const payload = buildOrderPayload();

    if (!payload.items.length) {
      toast.error('Cart is empty.');
      return;
    }

    if (isOnline) {
      mutation.mutate(payload);
    } else {
      // Queue offline
      const offlineTx: OfflineTransaction = {
        id:        `offline_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        payload,
        createdAt: new Date().toISOString(),
        retries:   0,
      };
      addToOfflineQueue(offlineTx);
      toast.success('Order saved offline. Will sync when back online.', { duration: 5000 });
      clearCart();
      setCheckoutOpen(false);
      onSuccess?.();
    }
  };

  return {
    isCheckoutOpen,
    openCheckout:  () => setCheckoutOpen(true),
    closeCheckout: () => setCheckoutOpen(false),
    completeOrder,
    isProcessing:  mutation.isPending,
  };
};