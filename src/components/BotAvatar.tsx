import React, { useState } from 'react';
import { ChessBot } from '../types/chess';

interface BotAvatarProps {
  bot: ChessBot;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9 rounded-md',
  md: 'w-12 h-12 rounded-lg',
  lg: 'w-16 h-16 rounded-lg',
  xl: 'w-24 h-24 sm:w-28 sm:h-28 rounded-xl',
};

// Avatar de bot con respaldo SVG estilizado si falla la carga de la imagen
export const BotAvatar: React.FC<BotAvatarProps> = ({ bot, size = 'md', className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!bot.avatarUrl || failed) {
    const initials = bot.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        className={`${SIZE_CLASSES[size]} relative overflow-hidden flex items-center justify-center shrink-0 select-none bg-[#2D2C28] ${className}`}
        style={{
          boxShadow: `inset 0 0 0 1px ${bot.accentColor}66`,
          backgroundImage: `radial-gradient(circle at 30% 25%, ${bot.accentColor}38, transparent 70%)`,
        }}
        aria-label={`Avatar de ${bot.name}`}
      >
        <svg viewBox="0 0 64 64" className="w-full h-full opacity-25 absolute inset-0" aria-hidden="true">
          <circle cx="32" cy="24" r="11" fill={bot.accentColor} />
          <path d="M12 58c2-13 10-20 20-20s18 7 20 20" fill={bot.accentColor} />
        </svg>
        <span className="relative z-10 font-mono-chess font-bold text-white text-sm tracking-tight">
          {initials}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} relative overflow-hidden shrink-0 bg-[#2D2C28] ${className}`}
      style={{ boxShadow: `inset 0 0 0 1px ${bot.accentColor}55` }}
    >
      <img
        src={bot.avatarUrl}
        alt={`Retrato de ${bot.name} (${bot.elo} Elo)`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
};
