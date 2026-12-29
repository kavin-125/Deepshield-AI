import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          displayMsg = `Data operation (${parsed.operationType || 'request'}) failed: ${parsed.error}`;
        }
      } catch {
        // Plain text message
      }
      return (
        <div className="min-h-screen bg-[#060C18] text-slate-100 flex items-center justify-center p-6">
          <div className="glass-surface rounded-xl max-w-lg w-full p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 mb-5">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-semibold text-white mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed mb-6 break-words">
              {displayMsg}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-cyan-400 text-[#060C18] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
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
