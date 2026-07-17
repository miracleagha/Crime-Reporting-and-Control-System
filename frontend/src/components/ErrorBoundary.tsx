import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-[#050505]">
          <div className="text-center max-w-lg">
            {/* Glitch effect background */}
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-emerald-500/5 rounded-full blur-3xl w-64 h-64 mx-auto" />
              <div className="relative w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
                <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>

            <h1 className="heading text-3xl font-light text-white mb-3">System Error</h1>
            <p className="text-white/50 mb-2">Something went wrong in the application.</p>
            <p className="text-xs text-white/30 font-mono mb-8 break-all">
              {this.state.error?.message || 'Unknown error'}
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-lg bg-white/5 border border-white/10 text-sm hover:bg-white/10 transition-all"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-5 py-2.5 rounded-lg bg-emerald-500 text-black text-sm font-medium hover:bg-emerald-400 transition-all"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
