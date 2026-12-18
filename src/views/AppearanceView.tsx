import React from 'react';
import { Monitor, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { ChessPieceSvg } from '../components/ChessPieceSvg';
import {
  BOARD_THEME_PRESETS,
  PIECE_STYLE_OPTIONS,
  useAppearance,
} from '../context/AppearanceContext';
import { BoardThemeId } from '../types/chess';

type ThemeMode = 'dark' | 'light' | 'system';

interface AppearanceViewProps {
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  muted: boolean;
  onToggleSound: () => void;
}

// Posición atractiva de medio juego (Ruy López / Italiana) para la vista previa en vivo
const PREVIEW_FEN = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 3 5';

const PRESET_ORDER: Exclude<BoardThemeId, 'custom'>[] = [
  'classic',
  'wood',
  'blue',
  'gray',
  'lichess',
];

export const AppearanceView: React.FC<AppearanceViewProps> = ({
  themeMode,
  onChangeThemeMode,
  muted,
  onToggleSound,
}) => {
  const { settings, boardColors, updateSettings, resetAppearance } = useAppearance();

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Apariencia
          </h1>
          <p className="text-sm text-[#5C5A54] dark:text-[#A3A199] mt-1">
            Personaliza el tablero, las piezas y la interfaz. Los cambios se guardan automáticamente en este dispositivo.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAppearance}
          className="g-btn-press min-h-[42px] px-3.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] flex items-center gap-1.5 self-start cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restablecer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel de controles */}
        <div className="lg:col-span-7 space-y-5">
          {/* Temas de tablero */}
          <section className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                Tema del tablero
              </h2>
              <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] mt-0.5">
                Elige uno de los tableros predefinidos o crea tu propia combinación de colores.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PRESET_ORDER.map((themeId, idx) => {
                const preset = BOARD_THEME_PRESETS[themeId];
                const active = settings.boardTheme === themeId;
                return (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => updateSettings({ boardTheme: themeId })}
                    aria-pressed={active}
                    style={{ animationDelay: `${idx * 35}ms` }}
                    className={`animate-stagger-item g-btn-press rounded-md border p-3 text-left flex flex-col gap-2.5 cursor-pointer ${
                      active
                        ? 'border-[#81B64C] bg-[#81B64C]/10 shadow-[0_0_0_1px_#81B64C]'
                        : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] hover:border-[#81B64C]/55'
                    }`}
                  >
                    {/* Muestra 2x2 de casillas */}
                    <div className="w-full h-11 rounded-sm overflow-hidden grid grid-cols-4 grid-rows-2 ring-1 ring-black/15">
                      {Array.from({ length: 8 }).map((_, cell) => {
                        const r = Math.floor(cell / 4);
                        const c = cell % 4;
                        const isLight = (r + c) % 2 === 0;
                        return (
                          <div
                            key={cell}
                            style={{
                              backgroundColor: isLight
                                ? preset.colors.light
                                : preset.colors.dark,
                            }}
                          />
                        );
                      })}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                        {preset.label}
                      </p>
                      <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] leading-snug">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Opción Personalizado */}
              <button
                type="button"
                onClick={() => updateSettings({ boardTheme: 'custom' })}
                aria-pressed={settings.boardTheme === 'custom'}
                className={`g-btn-press rounded-md border p-3 text-left flex flex-col gap-2.5 cursor-pointer ${
                  settings.boardTheme === 'custom'
                    ? 'border-[#81B64C] bg-[#81B64C]/10 shadow-[0_0_0_1px_#81B64C]'
                    : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] hover:border-[#81B64C]/55'
                }`}
              >
                <div className="w-full h-11 rounded-sm overflow-hidden grid grid-cols-4 grid-rows-2 ring-1 ring-black/15">
                  {Array.from({ length: 8 }).map((_, cell) => {
                    const r = Math.floor(cell / 4);
                    const c = cell % 4;
                    const isLight = (r + c) % 2 === 0;
                    return (
                      <div
                        key={cell}
                        style={{
                          backgroundColor: isLight ? settings.customLight : settings.customDark,
                        }}
                      />
                    );
                  })}
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                    Personalizado
                  </p>
                  <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] leading-snug">
                    Dos colores con selector libre
                  </p>
                </div>
              </button>
            </div>

            {/* Selectores de color cuando está activo Personalizado */}
            {settings.boardTheme === 'custom' && (
              <div className="pt-3 border-t border-[#D3CFC5] dark:border-[#3D3B37] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between gap-3 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <span className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] block">
                      Casillas claras
                    </span>
                    <span className="font-mono-chess text-[11px] text-[#5C5A54] dark:text-[#A3A199] uppercase">
                      {settings.customLight}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={settings.customLight}
                    onChange={(e) => updateSettings({ customLight: e.target.value })}
                    aria-label="Color de casillas claras"
                    className="w-10 h-9 rounded border border-black/15 cursor-pointer bg-transparent"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <span className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] block">
                      Casillas oscuras
                    </span>
                    <span className="font-mono-chess text-[11px] text-[#5C5A54] dark:text-[#A3A199] uppercase">
                      {settings.customDark}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={settings.customDark}
                    onChange={(e) => updateSettings({ customDark: e.target.value })}
                    aria-label="Color de casillas oscuras"
                    className="w-10 h-9 rounded border border-black/15 cursor-pointer bg-transparent"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Estilo de piezas */}
          <section className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                Estilo de piezas
              </h2>
              <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] mt-0.5">
                Cambia la silueta y el grosor de las piezas en todos los módulos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PIECE_STYLE_OPTIONS.map((opt) => {
                const active = settings.pieceStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ pieceStyle: opt.id })}
                    aria-pressed={active}
                    className={`g-btn-press rounded-md border p-3.5 text-left flex flex-col gap-3 cursor-pointer ${
                      active
                        ? 'border-[#81B64C] bg-[#81B64C]/10 shadow-[0_0_0_1px_#81B64C]'
                        : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] hover:border-[#81B64C]/55'
                    }`}
                  >
                    <div
                      className="flex items-center justify-center gap-2 rounded-sm py-2.5 px-2"
                      style={{
                        backgroundColor: boardColors.dark,
                      }}
                    >
                      <div className="w-9 h-9">
                        <ChessPieceSvg type="n" color="w" styleVariant={opt.id} />
                      </div>
                      <div className="w-9 h-9">
                        <ChessPieceSvg type="q" color="b" styleVariant={opt.id} />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] leading-snug">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Preferencias de interfaz y tablero */}
          <section className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
              Interfaz y preferencias
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC]">
                Tema de la aplicación
              </span>
              <div className="inline-flex rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D] p-1">
                {(
                  [
                    { id: 'dark' as const, label: 'Oscuro', icon: Moon },
                    { id: 'light' as const, label: 'Claro', icon: Sun },
                    { id: 'system' as const, label: 'Sistema', icon: Monitor },
                  ]
                ).map((item) => {
                  const Icon = item.icon;
                  const active = themeMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeThemeMode(item.id)}
                      aria-pressed={active}
                      className={`min-h-[36px] px-3 rounded-sm text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#81B64C] text-white font-semibold'
                          : 'text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#D3CFC5] dark:border-[#3D3B37] pt-2 divide-y divide-[#D3CFC5]/50 dark:divide-[#3D3B37]/60">
              <button
                type="button"
                role="switch"
                aria-checked={settings.showCoordinates}
                onClick={() =>
                  updateSettings({ showCoordinates: !settings.showCoordinates })
                }
                className="w-full min-h-[48px] flex items-center justify-between gap-4 py-2 text-left cursor-pointer"
              >
                <span className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC]">
                  Mostrar coordenadas (a–h, 1–8)
                </span>
                <span
                  className={`font-mono-chess text-xs font-bold ${
                    settings.showCoordinates
                      ? 'text-[#81B64C]'
                      : 'text-[#5C5A54] dark:text-[#A3A199]'
                  }`}
                >
                  {settings.showCoordinates ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={settings.pieceAnimations}
                onClick={() =>
                  updateSettings({ pieceAnimations: !settings.pieceAnimations })
                }
                className="w-full min-h-[48px] flex items-center justify-between gap-4 py-2 text-left cursor-pointer"
              >
                <span className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC]">
                  Animaciones de deslizamiento en el tablero
                </span>
                <span
                  className={`font-mono-chess text-xs font-bold ${
                    settings.pieceAnimations
                      ? 'text-[#81B64C]'
                      : 'text-[#5C5A54] dark:text-[#A3A199]'
                  }`}
                >
                  {settings.pieceAnimations ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={!muted}
                onClick={onToggleSound}
                className="w-full min-h-[48px] flex items-center justify-between gap-4 py-2 text-left cursor-pointer"
              >
                <span className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC] flex items-center gap-2">
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#81B64C]" />}
                  <span>Efectos de sonido</span>
                </span>
                <span
                  className={`font-mono-chess text-xs font-bold ${
                    !muted ? 'text-[#81B64C]' : 'text-[#5C5A54] dark:text-[#A3A199]'
                  }`}
                >
                  {!muted ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Vista previa en vivo del tablero */}
        <aside className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
                Vista previa en vivo
              </h2>
              <span className="text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
                {settings.boardTheme === 'custom'
                  ? 'Personalizado'
                  : BOARD_THEME_PRESETS[settings.boardTheme].label}{' '}
                ·{' '}
                {PIECE_STYLE_OPTIONS.find((p) => p.id === settings.pieceStyle)?.label}
              </span>
            </div>

            <ChessBoard
              fen={PREVIEW_FEN}
              orientation="w"
              interactive={false}
              lastMove={{ from: 'f1', to: 'c4' }}
              hintArrow={{ from: 'c4', to: 'f7', color: '#81B64C' }}
              moveBadge={{ square: 'c4', classification: 'BRILLIANT' }}
            />

            <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
              Puedes probar clic derecho sostenido en esta vista previa para comprobar las flechas tácticas.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
