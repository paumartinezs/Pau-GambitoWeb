import React from 'react';
import { MoveClassification } from '../types/chess';

export const CLASSIFICATION_META: Record<
  MoveClassification,
  { label: string; symbol: string; color: string; textColor: string }
> = {
  BRILLIANT: {
    label: 'Brillante',
    symbol: '!!',
    color: '#26C6DA',
    textColor: '#0E1311',
  },
  GREAT: {
    label: 'Genial',
    symbol: '!',
    color: '#5C9DFF',
    textColor: '#0E1311',
  },
  BEST: {
    label: 'Mejor jugada',
    symbol: '★',
    color: '#4FB279',
    textColor: '#0E1311',
  },
  EXCELLENT: {
    label: 'Excelente',
    symbol: '✓',
    color: '#81C784',
    textColor: '#0E1311',
  },
  GOOD: {
    label: 'Buena',
    symbol: '•',
    color: '#A5D6A7',
    textColor: '#0E1311',
  },
  INACCURACY: {
    label: 'Imprecisión',
    symbol: '?!',
    color: '#F5B041',
    textColor: '#0E1311',
  },
  MISTAKE: {
    label: 'Error',
    symbol: '?',
    color: '#EB7A34',
    textColor: '#0E1311',
  },
  BLUNDER: {
    label: 'Blunder',
    symbol: '??',
    color: '#E04F5F',
    textColor: '#FFFFFF',
  },
};

export const ClassificationBadge: React.FC<{
  classification: MoveClassification;
  size?: 'sm' | 'md';
  withLabel?: boolean;
}> = ({ classification, size = 'sm', withLabel = false }) => {
  const meta = CLASSIFICATION_META[classification] || CLASSIFICATION_META.GOOD;

  if (withLabel) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
        <span
          className="inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono-chess text-[11px] font-bold leading-none"
          style={{ backgroundColor: meta.color, color: meta.textColor }}
        >
          {meta.symbol}
        </span>
        <span style={{ color: meta.color }}>{meta.label}</span>
      </span>
    );
  }

  return (
    <span
      title={meta.label}
      className={`inline-flex items-center justify-center rounded-full font-mono-chess font-bold shadow-md ring-1 ring-black/25 ${
        size === 'sm' ? 'h-5 min-w-5 px-1 text-[10px]' : 'h-6 min-w-6 px-1.5 text-xs'
      }`}
      style={{ backgroundColor: meta.color, color: meta.textColor }}
    >
      {meta.symbol}
    </span>
  );
};
