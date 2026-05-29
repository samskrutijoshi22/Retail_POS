import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { CartItem, OfflineTransaction } from '@/types';

interface PosDB extends DBSchema {
  offline_orders: {
    key: string;
    value: OfflineTransaction;
  };
  cart_draft: {
    key: string;
    value: { items: CartItem[]; globalDiscount: number; updatedAt: string };
  };
}

const DB_NAME    = 'pos_offline_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<PosDB>> | null = null;

const getDB = (): Promise<IDBPDatabase<PosDB>> => {
  if (!dbPromise) {
    dbPromise = openDB<PosDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('offline_orders')) {
          db.createObjectStore('offline_orders', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cart_draft')) {
          db.createObjectStore('cart_draft', { keyPath: 'key' } as never);
        }
      },
    });
  }
  return dbPromise;
};

// ── Offline order queue ────────────────────────────────────────────────────
export const offlineDB = {
  addTransaction: async (tx: OfflineTransaction): Promise<void> => {
    const db = await getDB();
    await db.put('offline_orders', tx);
  },

  getAllTransactions: async (): Promise<OfflineTransaction[]> => {
    const db = await getDB();
    return db.getAll('offline_orders');
  },

  deleteTransaction: async (id: string): Promise<void> => {
    const db = await getDB();
    await db.delete('offline_orders', id);
  },

  updateRetryCount: async (id: string, retries: number): Promise<void> => {
    const db = await getDB();
    const tx = await db.get('offline_orders', id);
    if (tx) {
      await db.put('offline_orders', { ...tx, retries });
    }
  },

  clearAll: async (): Promise<void> => {
    const db = await getDB();
    await db.clear('offline_orders');
  },

  // ── Cart draft persistence ───────────────────────────────────────────────
  saveCartDraft: async (items: CartItem[], globalDiscount: number): Promise<void> => {
    const db = await getDB();
    await db.put('cart_draft', {
      key: 'current',
      items,
      globalDiscount,
      updatedAt: new Date().toISOString(),
    } as never);
  },

  loadCartDraft: async (): Promise<{ items: CartItem[]; globalDiscount: number } | null> => {
    const db = await getDB();
    const draft = await db.get('cart_draft', 'current' as never);
    if (!draft) return null;
    return { items: draft.items, globalDiscount: draft.globalDiscount };
  },

  clearCartDraft: async (): Promise<void> => {
    const db = await getDB();
    await db.delete('cart_draft', 'current' as never);
  },
};