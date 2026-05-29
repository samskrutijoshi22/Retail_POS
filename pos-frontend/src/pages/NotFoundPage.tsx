import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-surface-950 flex flex-col items-center justify-center gap-5 p-4 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <AlertTriangle size={56} className="text-amber-400 mx-auto" />
        <h1 className="text-white text-3xl font-bold">404</h1>
        <p className="text-surface-400">The page you're looking for doesn't exist.</p>
        <Button onClick={() => navigate('/pos')}>Go to POS Terminal</Button>
      </motion.div>
    </div>
  );
};