import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-[#81B64C]/40 bg-[#262522] px-3.5 py-2 text-xs font-medium text-[#F1F0EC] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#81B64C]" />
      <span>Modo sin conexión · Tablero, puzles y bots disponibles</span>
    </div>
  );
};
