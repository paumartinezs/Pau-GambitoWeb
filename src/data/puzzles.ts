import { TacticalPuzzle } from '../types/chess';

export const TACTICAL_PUZZLES: TacticalPuzzle[] = [
  {
    id: 'puz-pasillo-620',
    title: 'Mate del Pasillo',
    theme: 'Mate en la 8.ª fila',
    elo: 620,
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solutionUci: ['d1d8'],
    hintText: 'El rey negro está encerrado tras sus propios peones; busca la última fila.',
    explanation:
      'Td8# da jaque mate inmediato porque los peones de f7, g7 y h7 bloquean la escapatoria del rey negro.',
  },
  {
    id: 'puz-ataque-f7-680',
    title: 'Ataque a f7',
    theme: 'Punto débil f7',
    elo: 680,
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solutionUci: ['h5f7'],
    hintText: 'f7 solo está defendido por el rey; combina la dama con el alfil de c4.',
    explanation:
      'Dxf7# aprovecha la debilidad natural de f7 al inicio de la partida con el respaldo del alfil en c4.',
  },
  {
    id: 'puz-horquilla-real-760',
    title: 'Horquilla Real',
    theme: 'Ataque doble de caballo',
    elo: 760,
    fen: '4k3/5ppp/8/1q6/2N5/8/5PPP/6K1 w - - 0 1',
    solutionUci: ['c4d6', 'e8d7', 'd6b5'],
    hintText: 'Salta con el caballo dando jaque al rey y atacando a la dama a la vez.',
    explanation:
      'Cd6+ realiza un ataque doble sobre el rey en e8 y la dama en b5. Tras Rd7, Cxb5 gana la dama.',
  },
  {
    id: 'puz-mate-arabe-840',
    title: 'Mate Árabe',
    theme: 'Torre y caballo',
    elo: 840,
    fen: '7k/8/5N2/8/8/8/8/6RK w - - 0 1',
    solutionUci: ['g1g8'],
    hintText: 'El caballo en f6 controla g8 y h7. Solo falta el golpe de torre.',
    explanation:
      'Tg8# es el clásico Mate Árabe: el caballo defiende la torre en g8 y priva al rey de la casilla h7.',
  },
  {
    id: 'puz-mate-coz-920',
    title: 'Mate de la Coz',
    theme: 'Asfixia con caballo',
    elo: 920,
    fen: '6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1',
    solutionUci: ['e5f7'],
    hintText: 'El rey negro no tiene casillas libres por culpa de su propia torre y peones.',
    explanation:
      'Cf7# da mate de la coz: ninguna pieza negra puede capturar el caballo y el rey está completamente encerrado.',
  },
  {
    id: 'puz-clavada-mortal-1000',
    title: 'Clavada Mortal',
    theme: 'Clavada absoluta sobre la dama',
    elo: 1000,
    fen: '4k3/3q1ppp/8/8/P7/8/5PPP/3R1BK1 w - - 0 1',
    solutionUci: ['f1b5', 'e8f8', 'b5d7'],
    hintText: 'Clava la dama negra contra su rey usando el alfil en una casilla protegida.',
    explanation:
      'Ab5! clava la dama en d7 contra el rey en e8 y está defendido por el peón de a4. Las negras pierden la dama.',
  },
  {
    id: 'puz-coronacion-1060',
    title: 'Coronación Decisiva',
    theme: 'Promoción táctica',
    elo: 1060,
    fen: '8/4P1k1/8/8/8/8/6K1/4R3 w - - 0 1',
    solutionUci: ['e7e8q'],
    hintText: 'La torre apoya el avance definitivo del peón pasado hasta la octava fila.',
    explanation:
      'e8=D corona una dama con ventaja ganadora gracias al respaldo de la torre en e1.',
  },
  {
    id: 'puz-desviacion-1140',
    title: 'Sacrificio de Desviación',
    theme: 'Desviar al defensor',
    elo: 1140,
    fen: '3r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    solutionUci: ['d2d8'],
    hintText: 'La torre negra en d8 sostiene la última fila; elimínala con apoyo de tu torre.',
    explanation:
      'Dxd8# aprovecha la batería en la columna d para romper la defensa de la octava fila con mate.',
  },
  {
    id: 'puz-anastasia-1220',
    title: 'Mate de Anastasia',
    theme: 'Caballo y torre en la columna h',
    elo: 1220,
    fen: '7k/4N1p1/8/7Q/8/5R2/8/6K1 w - - 0 1',
    solutionUci: ['h5h7', 'h8h7', 'f3h3'],
    hintText: 'Sacrifica la dama en h7 para atraer al rey negro y rematar por la columna h.',
    explanation:
      '1. Dxh7+ Rxh7 2. Th3#! es el clásico Mate de Anastasia: el caballo de e7 cubre g8 y g6 mientras la torre cierra la columna.',
  },
  {
    id: 'puz-philidor-1300',
    title: 'Legado de Philidor',
    theme: 'Sacrificio de dama y mate de la coz',
    elo: 1300,
    fen: '5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1',
    solutionUci: ['c4g8', 'f8g8', 'h6f7'],
    hintText: 'Obliga a la torre negra a encerrar a su propio rey en g8 sacrificando la dama.',
    explanation:
      '1. Dg8+ Txg8 2. Cf7#! El famoso Legado de Philidor asfixia al rey con su propia torre.',
  },
  {
    id: 'puz-rayos-x-1360',
    title: 'Rayos X',
    theme: 'Ataque a través de la columna d',
    elo: 1360,
    fen: '3q2k1/5ppp/8/8/8/3Q4/5PPP/3R2K1 w - - 0 1',
    solutionUci: ['d3d8'],
    hintText: 'Tu torre en d1 respalda a la dama a través de la dama enemiga.',
    explanation:
      'Dxd8# aprovecha los rayos X de la torre en d1 a lo largo de toda la columna d.',
  },
  {
    id: 'puz-ruptura-final-1440',
    title: 'Ruptura en el Final',
    theme: 'Ruptura de peones',
    elo: 1440,
    fen: '8/ppp5/8/PPP5/8/8/4K3/6k1 w - - 0 1',
    solutionUci: ['b5b6', 'a7b6', 'c5c6'],
    hintText: 'Sacrifica el peón central de la mayoría en b6 para abrir paso a un peón pasado.',
    explanation:
      '1. b6! axb6 2. c6! (o si cxb6 sigue a6) garantiza que uno de los peones blancos corone sin oposición.',
  },
  {
    id: 'puz-tenedor-peon-1510',
    title: 'Tenedor de Peón',
    theme: 'Ataque doble con peón',
    elo: 1510,
    fen: 'r2q1rk1/ppp2ppp/2n1b3/4p3/3PP3/5N2/PPP2PPP/RNBQ1RK1 w - - 0 7',
    solutionUci: ['d4d5', 'c6e7', 'd5e6'],
    hintText: 'Avanza tu peón central para atacar simultáneamente a dos piezas menores negras.',
    explanation:
      '1. d5! ataca al caballo en c6 y al alfil en e6 al mismo tiempo; tras 1... Ce7 2. dxe6 las blancas ganan pieza.',
  },
  {
    id: 'puz-descubierta-1590',
    title: 'Jaque a la Descubierta',
    theme: 'Ataque descubierto sobre rey y dama',
    elo: 1590,
    fen: '1q2k3/5ppp/8/4B3/8/8/5PPP/4R1K1 w - - 0 1',
    solutionUci: ['e5c7', 'e8f8', 'c7b8'],
    hintText: 'Retira el alfil de e5 atacando la dama negra mientras descubres el jaque de tu torre en la columna e.',
    explanation:
      '1. Ac7+! descubre jaque con la torre sobre el rey en e8 y ataca a la dama en b8 al mismo tiempo; tras 1... Rf8, 2. Axb8 gana la dama.',
  },
];
