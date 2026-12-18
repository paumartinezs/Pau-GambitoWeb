import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#81B64C] px-4 py-2 text-xs font-semibold text-[#0E1311] hover:brightness-105 transition whitespace-nowrap cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Instalar' : 'Instalar aplicación'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center justify-center gap-2 min-h-[48px] rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-3.5 py-2 text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] transition whitespace-nowrap cursor-pointer"
        >
          <Share className="w-4 h-4 shrink-0 text-[#81B64C]" />
          <span>{compact ? 'Instalar iOS' : 'Instalar en iPhone / iPad'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Instrucciones para instalar en Safari iOS"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-lg font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5C5A54] dark:text-[#A3A199] hover:bg-[#ECE6D8] dark:hover:bg-[#302E2B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#5C5A54] dark:text-[#A3A199]">
                <li>1. Toca el botón <strong className="text-[#1F1E1B] dark:text-[#F1F0EC]">Compartir</strong> en la barra inferior de Safari.</li>
                <li>2. Desliza hacia abajo y elige <strong className="text-[#1F1E1B] dark:text-[#F1F0EC]">Añadir a pantalla de inicio</strong>.</li>
                <li>3. Pulsa <strong className="text-[#1F1E1B] dark:text-[#F1F0EC]">Añadir</strong> para usar Gambito en pantalla completa sin conexión.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[48px] rounded-xl bg-[#81B64C] text-sm font-semibold text-[#0E1311] cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
