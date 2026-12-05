import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6EF] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4DFD3] rounded-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#123D2A]">Something went wrong</h2>
            <p className="text-sm text-[#42544A] leading-relaxed">
              Your local farm records remain safely stored on this device. You can reload the
              screen to continue.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="w-full min-h-[44px] rounded-xl bg-[#123D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors"
            >
              Return to KisanMitra AI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
