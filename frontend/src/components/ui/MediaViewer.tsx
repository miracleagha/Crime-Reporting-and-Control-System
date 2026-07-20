import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  src: string;
  type: 'image' | 'video';
  fileName?: string;
}

/**
 * Fullscreen lightbox for viewing images and playing videos.
 * Renders at z-[70] so it sits above any GlassModal (z-50).
 */
export function MediaViewer({ isOpen, onClose, src, type, fileName }: MediaViewerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-md"
          onClick={onClose}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close viewer"
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-colors z-10"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Filename label */}
          {fileName && (
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 max-w-[60%] truncate text-xs text-white/60 font-mono">
              {fileName}
            </div>
          )}

          {/* Media content — stop propagation so clicks on the media don't close */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[95vw] max-h-[90vh] flex items-center justify-center"
          >
            {type === 'image' ? (
              <img
                src={src}
                alt={fileName || 'Evidence'}
                className="max-w-[95vw] max-h-[90vh] object-contain rounded-lg"
              />
            ) : (
              <video
                src={src}
                controls
                autoPlay
                preload="auto"
                playsInline
                className="max-w-[95vw] max-h-[90vh] rounded-lg bg-black"
              />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
