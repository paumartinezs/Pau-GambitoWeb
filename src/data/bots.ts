import botLuciaAvatar from '../assets/images/bot_lucia_avatar_1797614929530.jpg';
import botMateoAvatar from '../assets/images/bot_mateo_avatar_1797614929084.jpg';
import botSofiaAvatar from '../assets/images/bot_sofia_avatar_1797614930042.jpg';
import botCarlosAvatar from '../assets/images/bot_carlos_avatar_1797614931222.jpg';
import botElenaAvatar from '../assets/images/bot_elena_avatar_1797614932333.jpg';
import botAurelioAvatar from '../assets/images/bot_aurelio_avatar_1797614931364.jpg';
import { ChessBot } from '../types/chess';

// Catálogo de 6 bots calibrados por Elo con retratos y parámetros de búsqueda
export const CHESS_BOTS: ChessBot[] = [
  {
    id: 'bot-lucia-450',
    name: 'Lucía',
    elo: 450,
    title: 'Principiante',
    style: 'Directa e intuitiva',
    bio: 'Desarrolla piezas con naturalidad y comete descuidos tácticos frecuentes, ideal para practicar capturas y mates básicos.',
    searchDepth: 1,
    noiseCp: 290,
    signaturePiece: 'p',
    accentColor: '#96AF8B',
    avatarUrl: botLuciaAvatar,
  },
  {
    id: 'bot-mateo-800',
    name: 'Mateo',
    elo: 800,
    title: 'Jugador de club',
    style: 'Práctico y abierto',
    bio: 'Aprovecha piezas sin defensa y amenazas evidentes de mate si descuidas la seguridad del rey.',
    searchDepth: 1,
    noiseCp: 120,
    signaturePiece: 'n',
    accentColor: '#81B64C',
    avatarUrl: botMateoAvatar,
  },
  {
    id: 'bot-sofia-1150',
    name: 'Sofía',
    elo: 1150,
    title: 'Táctica juvenil',
    style: 'Activa en el centro',
    bio: 'Calcula combinaciones de dos jugadas y castiga rápidamente las piezas colgadas o los retrasos de desarrollo.',
    searchDepth: 2,
    noiseCp: 75,
    signaturePiece: 'b',
    accentColor: '#4A90E2',
    avatarUrl: botSofiaAvatar,
  },
  {
    id: 'bot-carlos-1500',
    name: 'Carlos',
    elo: 1500,
    title: 'Veterano de club',
    style: 'Sólido y posicional',
    bio: 'Respeta la estructura de peones, activa las torres en columnas abiertas y juega finales con paciencia.',
    searchDepth: 2,
    noiseCp: 25,
    signaturePiece: 'r',
    accentColor: '#1BACA6',
    avatarUrl: botCarlosAvatar,
  },
  {
    id: 'bot-elena-1850',
    name: 'Elena',
    elo: 1850,
    title: 'Candidata a maestra',
    style: 'Precisa y metódica',
    bio: 'Calcula tres jugadas de profundidad, explota casillas débiles y mantiene presión constante.',
    searchDepth: 3,
    noiseCp: 14,
    signaturePiece: 'q',
    accentColor: '#5C8BB0',
    avatarUrl: botElenaAvatar,
  },
  {
    id: 'bot-aurelio-2200',
    name: 'Aurelio X',
    elo: 2200,
    title: 'Gran Maestro',
    style: 'Profundo y riguroso',
    bio: 'Evalúa desequilibrios de material, defensa profiláctica y finales exactos sin concesiones.',
    searchDepth: 3,
    noiseCp: 0,
    signaturePiece: 'k',
    accentColor: '#D9AE4E',
    avatarUrl: botAurelioAvatar,
  },
];
