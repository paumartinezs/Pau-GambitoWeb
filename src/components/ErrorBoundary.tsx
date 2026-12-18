import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ha ocurrido un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F4EC] dark:bg-[#0E1311] text-[#171D1A] dark:text-[#F3EFE6]">
          <div className="max-w-md w-full rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-6 shadow-xl">
            <h2 className="font-serif text-2xl font-bold text-[#D9AE4E]">
              Algo salió mal
            </h2>
            <p className="mt-2 text-sm text-[#56615B] dark:text-[#A7B3AC]">
              Se ha producido un fallo en la aplicación. Puedes recargar para continuar tu sesión.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[48px] rounded-xl bg-[#D9AE4E] px-4 py-2.5 text-sm font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
