import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { downloadPortalBackup } from '../utils/backupStore';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  backupMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    backupMessage: '',
  };

  public static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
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

  private handleBackup = (): void => {
    const res = downloadPortalBackup();
    this.setState({ backupMessage: res.message });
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
            A temporary display error happened. Your saved data is safe in this browser. Press Reload to continue.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#64748B] break-words">
              {this.state.errorMessage}
            </p>
          )}
          {this.state.backupMessage && (
            <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
              {this.state.backupMessage}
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
              onClick={this.handleBackup}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#334155] hover:bg-[#F8FAFC]"
            >
              <Download className="h-4 w-4" />
              Download Backup
            </button>
          </div>
        </div>
      </div>
    );
  }
}
