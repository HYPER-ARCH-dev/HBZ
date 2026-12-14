import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[HBZ ErrorBoundary]', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  handleHardReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="max-w-xl mx-auto my-8 p-6 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#070B16] text-neutral-900 dark:text-neutral-100 space-y-4"
        >
          <div className="space-y-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
              Recovery Mode
            </span>
            <h2 className="text-base font-bold font-heading">
              {this.props.fallbackTitle || 'Interface Module Interrupted'}
            </h2>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-4 py-2 rounded-lg bg-[#0284C7] dark:bg-[#35D6E8] text-white dark:text-[#050914] text-xs font-semibold hover:brightness-105 transition-all"
            >
              Retry View
            </button>
            <button
              type="button"
              onClick={this.handleHardReload}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/[0.04] text-xs font-medium transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
