import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    let isQuota = readable.toLowerCase().includes('quota exceeded');

    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        isQuota = parsed.error.toLowerCase().includes('quota exceeded');
        if (isQuota) {
          readable = 'Database daily quota has been reached. Quota resets tomorrow.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          readable = `Permission denied while trying to ${parsed.operationType ?? 'access'} ${parsed.path ?? 'database'}. Please sign out and sign back in.`;
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Keep raw error message
    }

    return { hasError: true, message: readable, isQuotaError: isQuota };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-7 space-y-5 shadow-xs">
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="text-lg font-semibold text-slate-900">
                {this.state.isQuotaError ? 'Database Quota Reached' : 'Something went wrong'}
              </h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload Kinetix
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
