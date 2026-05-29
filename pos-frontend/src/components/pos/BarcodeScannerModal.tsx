// src/components/pos/BarcodeScannerModal.tsx  — NEW file

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, CameraOff } from 'lucide-react';
import { useBarcodeScanner } from '@/hooks/useBarcodeScanner';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

interface BarcodeScannerModalProps {
  isOpen:  boolean;
  onClose: () => void;
  onScan:  (barcode: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen, onClose, onScan,
}) => {
  const [error, setError] = useState('');

  const handleScan = (barcode: string) => {
    toast.success(`Scanned: ${barcode}`);
    onScan(barcode);
    onClose();
  };

  const videoRef = useBarcodeScanner({
    onScan:   handleScan,
    onError:  (err) => setError(err.message),
    enabled:  isOpen,
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-surface-800 border border-surface-700 rounded-2xl
                            w-full max-w-sm overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between p-4 border-b border-surface-700">
                <div className="flex items-center gap-2">
                  <Camera size={18} className="text-brand-400" />
                  <span className="text-white font-semibold">Barcode Scanner</span>
                </div>
                <button onClick={onClose} className="text-surface-400 hover:text-white transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-3">
                {error ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <CameraOff size={36} className="text-red-400" />
                    <p className="text-red-400 text-sm">{error}</p>
                    <p className="text-surface-500 text-xs">
                      Grant camera permission and try again,
                      or use the keyboard/SKU search instead.
                    </p>
                    <Button variant="secondary" size="sm" onClick={onClose}>
                      Close
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Video preview */}
                    <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
                      <video
                        ref={videoRef}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                      {/* Scanning crosshair overlay */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-48 h-32 border-2 border-brand-400 rounded-lg opacity-70">
                          <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-brand-400 rounded-tl" />
                          <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-brand-400 rounded-tr" />
                          <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-brand-400 rounded-bl" />
                          <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-brand-400 rounded-br" />
                        </div>
                        {/* Scanning line animation */}
                        <motion.div
                          animate={{ y: [-40, 40, -40] }}
                          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                          className="absolute w-44 h-0.5 bg-brand-400/70"
                        />
                      </div>
                    </div>

                    <p className="text-surface-400 text-xs text-center">
                      Point the camera at a barcode. It will auto-detect.
                    </p>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};