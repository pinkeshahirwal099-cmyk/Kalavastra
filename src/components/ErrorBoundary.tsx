import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
    let readable = error.message || 'Unexpected error';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) readable = parsed.error;
    } catch {
      // Plain error string
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#F4EFE6] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#161616] border border-[#E5DEC9] dark:border-neutral-800 rounded-2xl p-8 text-center shadow-sm">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-[#B8893B] mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-semibold mb-2">कुछ तकनीकी समस्या आई / Something went wrong</h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6 break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl bg-[#111111] text-white dark:bg-[#F4EFE6] dark:text-[#111111] font-medium hover:bg-[#B8893B] dark:hover:bg-[#B8893B] dark:hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              रीलोड करें / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
