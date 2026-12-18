import React from 'react';
import { Color, PieceStyleId, PieceType } from '../types/chess';

interface Props {
  type: PieceType;
  color: Color;
  styleVariant?: PieceStyleId;
  className?: string;
}

// Renderizador de piezas en 3 estilos: clásico (Staunton), minimalista y contrastado
export const ChessPieceSvg: React.FC<Props> = ({
  type,
  color,
  styleVariant = 'classic',
  className = 'w-full h-full',
}) => {
  const isWhite = color === 'w';

  if (styleVariant === 'minimalist') {
    const fill = isWhite ? '#F9F8F3' : '#232320';
    const stroke = isWhite ? '#2E2D29' : '#10100E';
    const inner = isWhite ? '#2E2D29' : '#D5D4CD';

    return (
      <svg
        viewBox="0 0 45 45"
        className={`${className} drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.3)] pointer-events-none select-none`}
        aria-hidden="true"
      >
        {type === 'p' && (
          <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
            <circle cx="22.5" cy="14" r="5.5" />
            <path d="M13 38h19l-2.5-10.5c-.6-2.5-2.6-4.5-5.2-5h-3.6c-2.6.5-4.6 2.5-5.2 5L13 38z" />
          </g>
        )}

        {type === 'r' && (
          <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
            <path d="M12 10h4.5v3.5h3.5V10h5v3.5h3.5V10H33v7l-3 2.5v13l2.5 5.5h-20l2.5-5.5v-13L12 17v-7z" />
            <line x1="15" y1="33" x2="30" y2="33" stroke={inner} strokeWidth="1.5" opacity="0.45" />
          </g>
        )}

        {type === 'n' && (
          <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
            <path d="M12 38h21l-1-10c-.6-7.5-4.2-15.5-13-17.5l-1.5 3.5-6.5 4.5 2 4.5 5.5-2c1.2 4-.8 7.5-4.5 10.5L12 38z" />
            <circle cx="19" cy="16.5" r="1.3" fill={inner} stroke="none" />
          </g>
        )}

        {type === 'b' && (
          <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
            <circle cx="22.5" cy="8.5" r="2.6" />
            <path d="M13 38h19l-2-5.5c3-4.5 3.5-12-7.5-21-11 9-10.5 16.5-7.5 21L13 38z" />
            <line x1="22.5" y1="19" x2="22.5" y2="26.5" stroke={inner} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="19" y1="22.5" x2="26" y2="22.5" stroke={inner} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {type === 'q' && (
          <g fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round">
            <circle cx="9" cy="13" r="2.5" />
            <circle cx="22.5" cy="9" r="2.7" />
            <circle cx="36" cy="13" r="2.5" />
            <path d="M12.5 38h20l3-21-8 7.5L22.5 12l-5 12.5-8-7.5 3 21z" />
            <line x1="13" y1="32.5" x2="32" y2="32.5" stroke={inner} strokeWidth="1.5" opacity="0.5" />
          </g>
        )}

        {type === 'k' && (
          <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
            <path d="M22.5 6.5v7M19 9.8h7" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M12.5 38h20l1.5-11c1.2-5.5-2.5-10-7.5-10-1.9 0-3.2.8-4 2.1-.8-1.3-2.1-2.1-4-2.1-5 0-8.7 4.5-7.5 10l1.5 11z" />
            <line x1="13" y1="32" x2="32" y2="32" stroke={inner} strokeWidth="1.6" opacity="0.5" />
          </g>
        )}
      </svg>
    );
  }

  // Clásico (Staunton) y Contrastado (bold) comparten geometría con mayor grosor y alto contraste en modo bold
  const isBold = styleVariant === 'bold';
  const fill = isWhite ? (isBold ? '#FFFFFF' : '#FAF7EF') : isBold ? '#161614' : '#262522';
  const stroke = isWhite ? (isBold ? '#141412' : '#2C2824') : isBold ? '#050504' : '#0E0E0C';
  const detail = isWhite ? (isBold ? '#141412' : '#2C2824') : isBold ? '#E8E6DE' : '#CFCBC0';
  const highlight = isWhite ? '#FFFFFF' : '#4A4942';
  const sw = isBold ? 2.15 : 1.55;

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${className} ${
        isBold ? 'drop-shadow-[0_2px_2px_rgba(0,0,0,0.48)]' : 'drop-shadow-[0_2px_1.5px_rgba(0,0,0,0.34)]'
      } pointer-events-none select-none`}
      aria-hidden="true"
    >
      {type === 'p' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
          />
          <path d="M14 37h17" stroke={detail} strokeWidth="1.2" opacity="0.55" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={fill}>
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" stroke={detail} strokeWidth="1.15" opacity="0.5" />
          <path d="M14 29.5h17" fill="none" stroke={detail} strokeWidth="1.15" opacity="0.5" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill={fill} />
          <path
            d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"
            fill={fill}
          />
          <circle cx="15" cy="15.5" r="0.95" fill={detail} stroke="none" />
          <path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill={detail} stroke="none" />
          <path d="M16 36.5h19" stroke={detail} strokeWidth="1.1" opacity="0.45" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <g fill={fill}>
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8" r="2.5" />
          </g>
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke={detail} strokeWidth="1.35" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.4" fill={fill} />
          <circle cx="14" cy="9" r="2.4" fill={fill} />
          <circle cx="22.5" cy="8" r="2.4" fill={fill} />
          <circle cx="31" cy="9" r="2.4" fill={fill} />
          <circle cx="39" cy="12" r="2.4" fill={fill} />
          <path
            d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"
            fill={fill}
          />
          <path
            d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"
            fill={fill}
          />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={detail} strokeWidth="1.15" />
          <path d="M10.5 36.5c6.5 1 17.5 1 24 0" fill="none" stroke={highlight} strokeWidth="0.9" opacity="0.35" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" stroke={detail} strokeWidth={isBold ? 2.2 : 1.8} />
          <path
            d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"
            fill={fill}
          />
          <path
            d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"
            fill={fill}
          />
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={detail}
            strokeWidth="1.15"
          />
        </g>
      )}
    </svg>
  );
};
