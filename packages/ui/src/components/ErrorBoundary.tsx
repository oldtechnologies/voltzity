import { Component, ErrorInfo, ReactNode } from 'react';
import { Logger } from '../utils/logger';

/**
 * Props for {@link ErrorBoundary}.
 */
export interface ErrorBoundaryProps {
  /** Child subtree protected by the error boundary. */
  children: ReactNode;
  /** Optional custom fallback renderer receiving the caught error. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
  /** Optional module label for diagnostic logging. */
  scope?: string;
}

/**
 * Internal state for {@link ErrorBoundary}.
 */
interface ErrorBoundaryState {
  /** Caught runtime error, or `null` when healthy. */
  error: Error | null;
}

/**
 * React Error Boundary that logs uncaught render errors via {@link Logger}
 * and renders a recoverable fallback UI instead of a blank screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  /** Current error boundary state. */
  public state: ErrorBoundaryState = { error: null };

  /**
   * Derives updated error state when a descendant throws during rendering.
   *
   * @param error - Thrown error instance.
   * @returns Updated state containing the error.
   */
  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  /**
   * Records caught component errors to the diagnostic logger.
   *
   * @param error - Thrown error instance.
   * @param info - React component stack trace.
   */
  public componentDidCatch(error: Error, info: ErrorInfo): void {
    Logger.error(
      this.props.scope ?? 'ErrorBoundary',
      `${error.message}\n${info.componentStack ?? ''}`
    );
  }

  /** Resets the error boundary state to retry rendering children. */
  private handleReset = (): void => {
    this.setState({ error: null });
  };

  /**
   * Renders children or the fallback UI when an error has been caught.
   *
   * @returns Rendered React node.
   */
  public render(): ReactNode {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleReset);
      }

      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-slate-950 text-slate-100 text-center">
          <div className="max-w-md rounded-2xl border border-red-500/30 bg-red-500/10 p-6 space-y-3">
            <h2 className="text-base font-bold text-red-400">Something went wrong</h2>
            <p className="text-xs text-slate-300 break-words">{this.state.error.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
