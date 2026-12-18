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
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F1EFEA] dark:bg-[#161512] text-[#1F1E1B] dark:text-[#F1F0EC]">
          <div className="max-w-md w-full rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-6 shadow-xl">
            <h2 className="font-serif text-2xl font-bold text-[#81B64C]">
              Algo salió mal
            </h2>
            <p className="mt-2 text-sm text-[#5C5A54] dark:text-[#A3A199]">
              Se ha producido un fallo en la aplicación. Puedes recargar para continuar tu sesión.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[48px] rounded-xl bg-[#81B64C] px-4 py-2.5 text-sm font-semibold text-[#161512] hover:brightness-105 transition cursor-pointer"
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
