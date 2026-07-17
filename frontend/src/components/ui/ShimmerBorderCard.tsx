import React from 'react';

interface ShimmerBorderCardProps {
  children: React.ReactNode;
  className?: string;
}

export function ShimmerBorderCard({ children, className = '' }: ShimmerBorderCardProps) {
  return (
    <div className={`relative rounded-xl overflow-hidden ${className}`}>
      {/* Shimmer border effect */}
      <div
        className="absolute inset-0 rounded-xl"
        style={{
          padding: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.3), transparent)',
          backgroundSize: '200% 100%',
          animation: 'shimmer 4s linear infinite',
        }}
      >
        <div className="w-full h-full rounded-xl bg-[#050505]" />
      </div>
      {/* Content */}
      <div className="relative z-10 rounded-xl glass p-6">
        {children}
      </div>
    </div>
  );
}
