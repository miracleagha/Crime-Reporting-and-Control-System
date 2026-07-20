import React from 'react';

interface MediaThumbnailProps {
  src: string;
  type: 'image' | 'video';
  fileName: string;
  onClick: () => void;
}

/**
 * Clickable thumbnail for image or video evidence.
 * For videos, shows the first frame (via preload="metadata") with a play overlay.
 * Clicking opens the MediaViewer lightbox.
 */
export function MediaThumbnail({ src, type, fileName, onClick }: MediaThumbnailProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full aspect-video overflow-hidden rounded-lg border border-white/10 bg-black/40 hover:border-emerald-500/40 transition-all"
      aria-label={`Open ${type}: ${fileName}`}
    >
      {type === 'image' ? (
        <img
          src={src}
          alt={fileName}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      ) : (
        <>
          {/* Video thumbnail: browser renders first frame from metadata */}
          <video
            src={src}
            preload="metadata"
            muted
            playsInline
            className="w-full h-full object-cover pointer-events-none"
          />
          {/* Play icon overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
            <div className="w-14 h-14 rounded-full bg-emerald-500/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-black ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        </>
      )}

      {/* Filename footer */}
      <div className="absolute bottom-0 inset-x-0 px-2 py-1.5 bg-gradient-to-t from-black/80 to-transparent">
        <p className="text-xs text-white/80 truncate text-left">{fileName}</p>
      </div>
    </button>
  );
}
