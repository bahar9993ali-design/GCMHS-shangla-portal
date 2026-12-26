import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected display error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('GCMHS Portal UI error:', error, info);
  }

  private handleReload = (): void => {
    try {
      document.body.classList.remove('dmc-print-active');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  private handleResetCacheAndReload = (): void => {
    try {
      window.localStorage.removeItem('gcmhs_smart_brain_academy_v1');
      window.localStorage.removeItem('gcmhs_final_results_v1');
      window.localStorage.removeItem('gcmhs_teacher_auth_v2');
      document.body.classList.remove('dmc-print-active');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F6F3] p-4 text-[#111C16]">
        <div className="w-full max-w-md rounded-3xl border-2 border-purple-200 bg-white p-6 text-center shadow-xl sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="heading-plain mt-4 font-display text-xl font-extrabold text-[#111C16]">
            GCMHS Portal — Recovery
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            A temporary display error happened. Press reload to restore the portal.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#64748B] break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:opacity-95"
            >
              <RefreshCw className="h-4 w-4" />
              Reload Website
            </button>
            <button
              type="button"
              onClick={this.handleResetCacheAndReload}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#334155] hover:bg-[#F8FAFC]"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Cache & Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
