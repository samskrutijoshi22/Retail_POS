import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui';

export const LoginPage: React.FC = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { login, isAuthenticated, isLoading } = useAuthStore();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error,    setError]    = useState('');

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/pos';

  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true });
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ok = await login({ email, password });
    if (!ok) setError('Invalid email or password.');
  };

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-brand-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <ShoppingCart size={28} className="text-white" />
          </div>
          <h1 className="text-white text-2xl font-bold">RetailPOS</h1>
          <p className="text-surface-400 text-sm mt-1">Sign in to your account</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-surface-800 border border-surface-700
                                                  rounded-2xl p-6 space-y-4 shadow-xl">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@pos.com"
            icon={<Mail size={15} />}
            autoComplete="email"
            required
          />

          <Input
            label="Password"
            type={showPass ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            icon={<Lock size={15} />}
            iconRight={
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="hover:text-white transition-colors"
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
            autoComplete="current-password"
            required
          />

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-400 text-sm text-center"
            >
              {error}
            </motion.p>
          )}

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={isLoading}
          >
            Sign In
          </Button>
        </form>

        <p className="text-surface-500 text-xs text-center mt-4">
          Omnichannel Retail POS · Infotact Solutions
        </p>
      </motion.div>
    </div>
  );
};