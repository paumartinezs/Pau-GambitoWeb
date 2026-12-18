import React from 'react';
import { MoveClassification } from '../types/chess';

// Nombres y colores oficiales de clasificación estilo chess.com
export const CLASSIFICATION_META: Record<
  MoveClassification,
  { label: string; symbol: string; color: string; textColor: string }
> = {
  BRILLIANT: {
    label: 'Brillante',
    symbol: '!!',
    color: '#1BACA6',
    textColor: '#FFFFFF',
  },
  GREAT: {
    label: 'Genial',
    symbol: '!',
    color: '#5C8BB0',
    textColor: '#FFFFFF',
  },
  BEST: {
    label: 'Mejor',
    symbol: '★',
    color: '#81B64C',
    textColor: '#FFFFFF',
  },
  EXCELLENT: {
    label: 'Excelente',
    symbol: '✓',
    color: '#95BB4A',
    textColor: '#1F1E1B',
  },
  GOOD: {
    label: 'Buena',
    symbol: '•',
    color: '#96AF8B',
    textColor: '#1F1E1B',
  },
  INACCURACY: {
    label: 'Imprecisión',
    symbol: '?!',
    color: '#F7C631',
    textColor: '#1F1E1B',
  },
  MISTAKE: {
    label: 'Error',
    symbol: '?',
    color: '#FFA459',
    textColor: '#1F1E1B',
  },
  BLUNDER: {
    label: 'Blunder',
    symbol: '??',
    color: '#FA412D',
    textColor: '#FFFFFF',
  },
};

export const ClassificationBadge: React.FC<{
  classification: MoveClassification;
  size?: 'xs' | 'sm' | 'md';
  withLabel?: boolean;
}> = ({ classification, size = 'sm', withLabel = false }) => {
  const meta = CLASSIFICATION_META[classification] || CLASSIFICATION_META.GOOD;

  if (withLabel) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
        <span
          className="inline-flex items-center justify-center rounded-sm px-1.5 py-0.5 font-mono-chess text-[10px] font-bold leading-none shadow-sm"
          style={{ backgroundColor: meta.color, color: meta.textColor }}
        >
          {meta.symbol}
        </span>
        <span style={{ color: meta.color }}>{meta.label}</span>
      </span>
    );
  }

  const sizeClass =
    size === 'xs'
      ? 'h-4 min-w-4 px-0.5 text-[9px]'
      : size === 'sm'
        ? 'h-5 min-w-5 px-1 text-[10px]'
        : 'h-6 min-w-6 px-1.5 text-xs';

  return (
    <span
      title={meta.label}
      aria-label={meta.label}
      className={`animate-badge-pop inline-flex items-center justify-center rounded-full font-mono-chess font-bold shadow-md ring-1 ring-black/30 leading-none ${sizeClass}`}
      style={{ backgroundColor: meta.color, color: meta.textColor }}
    >
      {meta.symbol}
    </span>
  );
};
