import React from 'react';
import { ReportStatus } from '@/types';

interface StatusBadgeProps {
  status: ReportStatus;
  size?: 'sm' | 'md';
}

const statusConfig: Record<ReportStatus, { label: string; color: string; dotColor: string; pulse: boolean }> = {
  unseen: {
    label: 'Unseen',
    color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    dotColor: 'bg-yellow-400',
    pulse: true,
  },
  viewed: {
    label: 'Viewed',
    color: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    dotColor: 'bg-blue-400',
    pulse: false,
  },
  under_review: {
    label: 'Under Review',
    color: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    dotColor: 'bg-purple-400',
    pulse: true,
  },
  resolved: {
    label: 'Resolved',
    color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    dotColor: 'bg-emerald-400',
    pulse: false,
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = statusConfig[status];
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${config.color} ${sizeClasses} font-medium`}>
      <span className={`relative w-2 h-2 rounded-full ${config.dotColor}`}>
        {config.pulse && (
          <span className={`absolute inset-0 rounded-full ${config.dotColor} animate-ping opacity-75`} />
        )}
      </span>
      {config.label}
    </span>
  );
}
