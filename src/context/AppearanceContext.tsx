import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppearanceSettings,
  BoardThemeColors,
  BoardThemeId,
  PieceStyleId,
} from '../types/chess';

const APPEARANCE_STORAGE_KEY = 'gambito_appearance_v1';

// Definición de temas de tablero (estilo chess.com, madera, azul, gris, Lichess y personalizado)
export const BOARD_THEME_PRESETS: Record<
  Exclude<BoardThemeId, 'custom'>,
  { label: string; description: string; colors: BoardThemeColors }
> = {
  classic: {
    label: 'Clásico',
    description: 'Verde y crema de alto contraste',
    colors: {
      light: '#EEEED2',
      dark: '#769656',
      lastLight: '#F6F669',
      lastDark: '#BACA44',
      selectedLight: '#F7F769',
      selectedDark: '#BBCB2B',
      coordOnLight: '#5E7C41',
      coordOnDark: '#EEEED2',
    },
  },
  wood: {
    label: 'Madera',
    description: 'Nogal y arce torneado',
    colors: {
      light: '#F0D9B5',
      dark: '#B58863',
      lastLight: '#F7E786',
      lastDark: '#CBB14A',
      selectedLight: '#F3E06E',
      selectedDark: '#BCA23B',
      coordOnLight: '#8E6443',
      coordOnDark: '#F0D9B5',
    },
  },
  blue: {
    label: 'Azul',
    description: 'Pizarra azul y marfil frío',
    colors: {
      light: '#EAE9D2',
      dark: '#4B7399',
      lastLight: '#C5E3F6',
      lastDark: '#73A6C8',
      selectedLight: '#A8D8F0',
      selectedDark: '#5C92B8',
      coordOnLight: '#3B5E7E',
      coordOnDark: '#EAE9D2',
    },
  },
  gray: {
    label: 'Gris',
    description: 'Neutro sobrio para estudio largo',
    colors: {
      light: '#DCDCDC',
      dark: '#6E7378',
      lastLight: '#E5DF99',
      lastDark: '#9FA067',
      selectedLight: '#F2E58D',
      selectedDark: '#9B9A58',
      coordOnLight: '#52565A',
      coordOnDark: '#DCDCDC',
    },
  },
  lichess: {
    label: 'Lichess',
    description: 'Marrón claro y oscuro tradicional',
    colors: {
      light: '#EBD3B1',
      dark: '#8D6242',
      lastLight: '#E5DF6F',
      lastDark: '#B3A13E',
      selectedLight: '#F3EA7C',
      selectedDark: '#AA9635',
      coordOnLight: '#6F4A30',
      coordOnDark: '#EBD3B1',
    },
  },
};

export const PIECE_STYLE_OPTIONS: {
  id: PieceStyleId;
  label: string;
  description: string;
}[] = [
  {
    id: 'classic',
    label: 'Clásico',
    description: 'Silueta tradicional Staunton con trazo fino',
  },
  {
    id: 'minimalist',
    label: 'Minimalista',
    description: 'Geometría limpia y plana de lectura rápida',
  },
  {
    id: 'bold',
    label: 'Contrastado',
    description: 'Contorno grueso optimizado para móvil y pantallas pequeñas',
  },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  boardTheme: 'classic',
  customLight: '#EAEAEA',
  customDark: '#4D7C5F',
  pieceStyle: 'classic',
  showCoordinates: true,
  pieceAnimations: true,
};

// Utilidades de color para calcular contraste y resaltado dinámico en temas personalizados
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(normalized, 16);
  if (Number.isNaN(num)) return { r: 128, g: 128, b: 128 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * weightB,
    a.g + (b.g - a.g) * weightB,
    a.b + (b.b - a.b) * weightB,
  );
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function resolveBoardColors(settings: AppearanceSettings): BoardThemeColors {
  if (settings.boardTheme !== 'custom') {
    return BOARD_THEME_PRESETS[settings.boardTheme].colors;
  }
  const light = settings.customLight || DEFAULT_APPEARANCE.customLight;
  const dark = settings.customDark || DEFAULT_APPEARANCE.customDark;
  return {
    light,
    dark,
    lastLight: mixHex(light, '#F7E74F', 0.48),
    lastDark: mixHex(dark, '#D9CC3D', 0.46),
    selectedLight: mixHex(light, '#F7E74F', 0.65),
    selectedDark: mixHex(dark, '#C5BA2E', 0.6),
    coordOnLight: relativeLuminance(light) > 0.45 ? mixHex(dark, '#111111', 0.18) : '#F4F4F0',
    coordOnDark: relativeLuminance(dark) < 0.45 ? mixHex(light, '#FFFFFF', 0.15) : '#1E1E1B',
  };
}

function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    const validThemes: BoardThemeId[] = ['classic', 'wood', 'blue', 'gray', 'lichess', 'custom'];
    const validPieces: PieceStyleId[] = ['classic', 'minimalist', 'bold'];
    return {
      boardTheme: validThemes.includes(parsed.boardTheme as BoardThemeId)
        ? (parsed.boardTheme as BoardThemeId)
        : DEFAULT_APPEARANCE.boardTheme,
      customLight:
        typeof parsed.customLight === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.customLight)
          ? parsed.customLight
          : DEFAULT_APPEARANCE.customLight,
      customDark:
        typeof parsed.customDark === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.customDark)
          ? parsed.customDark
          : DEFAULT_APPEARANCE.customDark,
      pieceStyle: validPieces.includes(parsed.pieceStyle as PieceStyleId)
        ? (parsed.pieceStyle as PieceStyleId)
        : DEFAULT_APPEARANCE.pieceStyle,
      showCoordinates:
        typeof parsed.showCoordinates === 'boolean'
          ? parsed.showCoordinates
          : DEFAULT_APPEARANCE.showCoordinates,
      pieceAnimations:
        typeof parsed.pieceAnimations === 'boolean'
          ? parsed.pieceAnimations
          : DEFAULT_APPEARANCE.pieceAnimations,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

interface AppearanceContextValue {
  settings: AppearanceSettings;
  boardColors: BoardThemeColors;
  updateSettings: (patch: Partial<AppearanceSettings>) => void;
  resetAppearance: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppearanceSettings>(() => loadAppearance());

  useEffect(() => {
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar si localStorage está lleno o restringido
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppearanceSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAppearance = useCallback(() => {
    setSettings(DEFAULT_APPEARANCE);
  }, []);

  const boardColors = useMemo(() => resolveBoardColors(settings), [settings]);

  return (
    <AppearanceContext.Provider
      value={{
        settings,
        boardColors,
        updateSettings,
        resetAppearance,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
};

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    throw new Error('useAppearance debe usarse dentro de AppearanceProvider');
  }
  return ctx;
}
