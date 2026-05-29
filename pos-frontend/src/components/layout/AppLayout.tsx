// src/components/layout/AppLayout.tsx  — REPLACE your existing file
// Change: Dashboard added to nav for admin/manager

import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, BarChart3, Users,
  LogOut, Menu, Layers, LayoutDashboard, ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { NetworkStatus, OnlineDot } from '@/components/common/NetworkStatus';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_ITEMS = [
  { to: '/pos',       icon: ShoppingCart,    label: 'POS Terminal', roles: ['admin','manager','cashier'] },
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',    roles: ['admin','manager'] },
  { to: '/products',  icon: Package,         label: 'Products',     roles: ['admin','manager'] },
  { to: '/inventory', icon: Layers,          label: 'Inventory',    roles: ['admin','manager'] },
  { to: '/orders',    icon: BarChart3,       label: 'Orders',       roles: ['admin','manager'] },
  { to: '/users',     icon: Users,           label: 'Users',        roles: ['admin'] },
];

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate         = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const allowedNav = NAV_ITEMS.filter((n) => n.roles.includes(user?.role ?? ''));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <nav className="flex flex-col h-full bg-surface-900 border-r border-surface-700">
      {/* Logo */}
      <div className="p-5 border-b border-surface-700">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <ShoppingCart size={16} className="text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">RetailPOS</p>
            <p className="text-surface-500 text-xs mt-0.5">Omnichannel</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 p-3 space-y-1 overflow-y-auto">
        {allowedNav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
              transition-colors group
              ${isActive
                ? 'bg-brand-600/20 text-brand-400 border border-brand-600/30'
                : 'text-surface-400 hover:text-white hover:bg-surface-800'}
            `}
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-brand-400' : ''} />
                {label}
                {isActive && (
                  <ChevronRight size={14} className="ml-auto text-brand-400" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* User + logout */}
      <div className="p-3 border-t border-surface-700 space-y-2">
        <div className="flex items-center gap-2 px-3 py-2">
          <OnlineDot />
          <div className="flex-1 min-w-0">
            <p className="text-white text-xs font-medium truncate">{user?.name}</p>
            <p className="text-surface-500 text-xs capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm
                     text-red-400 hover:bg-red-900/20 hover:text-red-300 transition-colors"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </nav>
  );

  return (
    <div className="flex h-screen bg-surface-950 overflow-hidden">
      {/* Desktop sidebar */}
      <div className="w-60 hidden lg:block flex-shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="fixed left-0 top-0 h-full w-64 z-50 lg:hidden"
            >
              <SidebarContent />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-surface-700
                           bg-surface-900 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-surface-400 hover:text-white transition-colors"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <NetworkStatus />
        </header>

        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};