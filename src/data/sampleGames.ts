export interface SampleGame {
  id: string;
  title: string;
  subtitle: string;
  pgn: string;
}

export const SAMPLE_GAMES: SampleGame[] = [
  {
    id: 'sample-opera-1858',
    title: 'La Ópera de París (1858)',
    subtitle: 'Paul Morphy vs Duque de Brunswick y Conde Isouard',
    pgn: `[Event "Ópera de París"]
[Site "París FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duque de Brunswick / Conde Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'sample-club-blunder',
    title: 'Trampa de Club con Blunder',
    subtitle: 'Partida didáctica con errores tácticos en la apertura',
    pgn: `[Event "Torneo de Club"]
[Site "Madrid ESP"]
[White "Jugador de Club"]
[Black "Rival Táctico"]
[Result "0-1"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1`,
  },
  {
    id: 'sample-legal-1750',
    title: 'Mate de Légal (1750)',
    subtitle: 'Sire de Légal vs Saint Brie — Sacrificio clásico de dama',
    pgn: `[Event "Café de la Régence"]
[Site "París FRA"]
[Date "1750"]
[White "Sire de Légal"]
[Black "Saint Brie"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5# 1-0`,
  },
];
