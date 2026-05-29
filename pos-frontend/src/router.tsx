// src/router.tsx  — REPLACE your existing file
// Change: /dashboard route added for manager and admin

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout }     from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage }      from '@/pages/LoginPage';
import { POSPage }        from '@/pages/POSPage';
import { ProductsPage }   from '@/pages/ProductsPage';
import { DashboardPage }  from '@/pages/DashboardPage';
import { OrdersPage, InventoryPage } from '@/pages/OrdersAndInventoryPages';
import { UsersPage }      from '@/pages/UsersPage';
import { NotFoundPage }   from '@/pages/NotFoundPage';

export const AppRouter: React.FC = () => (
  <Routes>
    {/* Public */}
    <Route path="/login" element={<LoginPage />} />

    {/* Protected shell */}
    <Route
      path="/"
      element={
        <ProtectedRoute>
          <AppLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<Navigate to="/pos" replace />} />

      {/* All logged-in users */}
      <Route path="pos" element={<POSPage />} />

      {/* Manager + Admin */}
      <Route
        path="dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="products"
        element={
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <ProductsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="inventory"
        element={
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <InventoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="orders"
        element={
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <OrdersPage />
          </ProtectedRoute>
        }
      />

      {/* Admin only */}
      <Route
        path="users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UsersPage />
          </ProtectedRoute>
        }
      />
    </Route>

    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);