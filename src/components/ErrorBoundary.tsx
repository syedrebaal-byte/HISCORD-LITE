import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Unexpected error' };
  }

  override render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          parsedMsg = `${parsed.error} (${parsed.operationType} on ${parsed.path})`;
        }
      } catch {
        // non-JSON error
      }
      return (
        <div className="min-h-screen bg-[#1e1f22] text-[#f2f3f5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#2b2d31] border border-white/10 rounded-xl p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold font-display text-white">
              Something went sideways in Hiscord
            </h2>
            <p className="text-sm text-[#b5bac1] break-words">{parsedMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-medium transition-colors"
            >
              Reload Hiscord
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
