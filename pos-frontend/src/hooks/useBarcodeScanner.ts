// src/hooks/useBarcodeScanner.ts  — NEW file

import { useEffect, useRef, useCallback } from 'react';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';

interface BarcodeScannerOptions {
  onScan:    (barcode: string) => void;
  onError?:  (error: Error) => void;
  enabled?:  boolean;
}

/**
 * Activates the device camera and decodes barcodes in real time.
 * Returns a ref to attach to a <video> element.
 *
 * Usage:
 *   const videoRef = useBarcodeScanner({ onScan: (code) => handleScan(code) });
 *   <video ref={videoRef} className="w-full rounded-xl" />
 */
export const useBarcodeScanner = ({
  onScan,
  onError,
  enabled = true,
}: BarcodeScannerOptions) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);

  const startScanner = useCallback(async () => {
  if (!videoRef.current || !enabled) return;

  try {
    readerRef.current = new BrowserMultiFormatReader();

    // Get camera devices using browser API
    const devices = await navigator.mediaDevices.enumerateDevices();

    const videoDevices = devices.filter(
      (device) => device.kind === 'videoinput'
    );

    if (!videoDevices.length) {
      onError?.(new Error('No camera found on this device.'));
      return;
    }

    // Prefer back camera on mobile
    const deviceId =
      videoDevices.find((d) =>
        d.label.toLowerCase().includes('back')
      )?.deviceId || videoDevices[0].deviceId;

   // Ask permission for camera first
await navigator.mediaDevices.getUserMedia({
  video: { deviceId: { exact: deviceId } },
});

await readerRef.current.decodeFromVideoDevice(
  deviceId,
  videoRef.current,
  (result, err) => {
    if (result) {
      onScan(result.getText());
    }

    if (err && !(err instanceof NotFoundException)) {
      console.warn('[BarcodeScanner]', err);
    }
  }
);
  } catch (err) {
    onError?.(
      err instanceof Error ? err : new Error(String(err))
    );
  }
}, [enabled, onScan, onError]);
  const stopScanner = useCallback(() => {
    readerRef.current?.reset();
    readerRef.current = null;
  }, []);

  useEffect(() => {
    if (enabled) {
      startScanner();
    } else {
      stopScanner();
    }
    return () => stopScanner();
  }, [enabled, startScanner, stopScanner]);

  return videoRef;
};

// ── Keyboard / USB barcode scanner (HID mode) ─────────────────────────────
// Most USB barcode scanners act as a keyboard: they type the barcode
// and press Enter. This hook captures that.

interface KeyboardScannerOptions {
  onScan:   (barcode: string) => void;
  enabled?: boolean;
  minLength?: number;   // ignore strings shorter than this (default 3)
}

export const useKeyboardBarcodeScanner = ({
  onScan,
  enabled   = true,
  minLength = 3,
}: KeyboardScannerOptions) => {
  const bufferRef   = useRef('');
  const lastKeyTime = useRef(0);
  const BARCODE_SPEED_MS = 50; // scanners type much faster than humans

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();

      // Reset buffer if there's been a long gap (human typing)
      if (now - lastKeyTime.current > 500) {
        bufferRef.current = '';
      }
      lastKeyTime.current = now;

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim();
        bufferRef.current = '';
        if (code.length >= minLength) {
          onScan(code);
        }
        return;
      }

      // Only accumulate printable characters
      if (e.key.length === 1) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, minLength, onScan]);
};