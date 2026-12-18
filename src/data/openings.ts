import { Opening } from '../types/chess';

export const OPENINGS_LIBRARY: Opening[] = [
  {
    id: 'op-italiana-c50',
    eco: 'C50',
    name: 'Apertura Italiana',
    category: 'Abiertas',
    playerColor: 'w',
    summary:
      'Una de las aperturas más clásicas y educativas. Desarrolla piezas rápido hacia el centro y apunta al punto débil f7.',
    keyIdeas: [
      'Controlar el centro con c3 y d4 en el momento oportuno.',
      'Presionar la casilla f7 con el alfil en c4.',
      'Enrocar rápido en corto y maniobrar con Cb1-d2-f1-g3.',
    ],
    trapWarning:
      'Evita jugar Cg5 prematuramente sin desarrollo completo si las negras responden con ...d5 y ...Ca5 ganando tiempos.',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Ocupa el centro y libera la diagonal del alfil de rey y la dama.' },
      { uci: 'e7e5', san: 'e5', comment: 'Las negras responden simétricamente disputando las casillas centrales.' },
      { uci: 'g1f3', san: 'Cf3', comment: 'Desarrolla el caballo atacando e5 y preparando el enroque.' },
      { uci: 'b8c6', san: 'Cc6', comment: 'Defiende el peón de e5 mientras desarrolla una pieza al centro.' },
      { uci: 'f1c4', san: 'Ac4', comment: 'El alfil italiano apunta directo al punto más vulnerable del negro: f7.' },
      { uci: 'f8c5', san: 'Ac5', comment: 'Giuoco Piano: las negras replican activando su propio alfil hacia f2.' },
      { uci: 'c2c3', san: 'c3', comment: 'Prepara la ruptura central d4 con soporte sólido.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Contrataque inmediato sobre el peón blanco de e4.' },
      { uci: 'd2d4', san: 'd4', comment: 'Golpe central que abre líneas e inicia la lucha por la iniciativa.' },
    ],
  },
  {
    id: 'op-espanola-c60',
    eco: 'C60',
    name: 'Apertura Española (Ruy López)',
    category: 'Abiertas',
    playerColor: 'w',
    summary:
      'Considerada la prueba más exigente tras 1.e4 e5. Presiona indirectamente el centro negro atacando al defensor de e5.',
    keyIdeas: [
      'Presionar el caballo de c6 para debilitar la defensa de e5.',
      'Mantener la tensión central y enrocar antes de abrir el juego.',
      'Preparar c3 y d4 con la torre en e1.',
    ],
    trapWarning:
      'En la Defensa Morphy (3...a6), no captures en c6 sin motivo si no ganas el peón de e5 (tras 4.Axc6 dxc6 5.Cxe5? Dd4! recupera el peón).',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Toma de espacio central.' },
      { uci: 'e7e5', san: 'e5', comment: 'Respuesta clásica simétrica.' },
      { uci: 'g1f3', san: 'Cf3', comment: 'Ataque directo al peón de e5.' },
      { uci: 'b8c6', san: 'Cc6', comment: 'Defensa natural del peón central.' },
      { uci: 'f1b5', san: 'Ab5', comment: 'La jugada característica de Ruy López: presiona al defensor de e5.' },
      { uci: 'a7a6', san: 'a6', comment: 'Defensa Morphy: obliga al alfil blanco a decidir si retrocede o cambia.' },
      { uci: 'b5a4', san: 'Aa4', comment: 'Mantiene la presión diagonal sin ceder la pareja de alfiles.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Desarrolla y ataca e4 antes de cerrar el centro.' },
      { uci: 'e1g1', san: 'O-O', comment: 'Asegura al rey y deja el peón de e4 como cebo táctico temporal.' },
    ],
  },
  {
    id: 'op-siciliana-najdorf-b20',
    eco: 'B20',
    name: 'Defensa Siciliana Najdorf',
    category: 'Semiabiertas',
    playerColor: 'b',
    summary:
      'La defensa más combativa frente a 1.e4. Las negras rompen la simetría desde la primera jugada para luchar por la victoria.',
    keyIdeas: [
      'Cambiar el peón lateral c por el peón central d del blanco.',
      'Controlar d5 y preparar contrajuego en la columna semiabierta c.',
      'Con ...a6 (Najdorf) evitar saltos molestos a b5 y preparar ...e5 o ...b5.',
    ],
    trapWarning:
      'No descuides el desarrollo del flanco de rey ni permitas que el blanco sacrifique en e6 o f5 con tu rey aún en e8.',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Las blancas abren con el peón de rey.' },
      { uci: 'c7c5', san: 'c5', comment: 'Siciliana: lucha asimétrica por la casilla d4.' },
      { uci: 'g1f3', san: 'Cf3', comment: 'Prepara el avance d4.' },
      { uci: 'd7d6', san: 'd6', comment: 'Controla e5 y abre paso al alfil de casillas blancas.' },
      { uci: 'd2d4', san: 'd4', comment: 'Siciliana Abierta: el blanco busca ventaja de espacio.' },
      { uci: 'c5d4', san: 'cxd4', comment: 'Las negras consiguen mayoría de peones centrales (e y d frente a e).' },
      { uci: 'f3d4', san: 'Cxd4', comment: 'El caballo ocupa temporalmente el centro.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Ataque al peón de e4 obligando a defenderlo.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Defiende e4 y desarrolla el caballo de dama.' },
      { uci: 'a7a6', san: 'a6', comment: 'Variante Najdorf: jugada flexible que frena Ab5+ y prepara ...e5 o ...b5.' },
    ],
  },
  {
    id: 'op-francesa-c00',
    eco: 'C00',
    name: 'Defensa Francesa',
    category: 'Semiabiertas',
    playerColor: 'b',
    summary:
      'Estructura sólida y contragolpeadora. Las negras ceden un poco de espacio inicial para atacar la cadena central blanca con ...c5 y ...f6.',
    keyIdeas: [
      'Presionar la base de la cadena en d4 con ...c5 y ...Cc6.',
      'Resolver la actividad del alfil de c8 buscando cambiarlo o activarlo vía a6.',
      'Ruptura ...f6 cuando el centro quede bloqueado.',
    ],
    trapWarning:
      'Vigila el alfil de c8 ("alfil malo" de la Francesa) para que no quede encerrado detrás de tus propios peones.',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Blancas toman el centro.' },
      { uci: 'e7e6', san: 'e6', comment: 'Defensa Francesa: prepara ...d5 bien respaldado.' },
      { uci: 'd2d4', san: 'd4', comment: 'Blancas forman el dúo central ideal.' },
      { uci: 'd7d5', san: 'd5', comment: 'Desafía de inmediato al peón de e4.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Variante Clásica defendiendo e4.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Aumenta la presión sobre e4.' },
      { uci: 'c1g5', san: 'Ag5', comment: 'Clava el caballo de f6 amenazando ganar espacio con e5.' },
      { uci: 'f8e7', san: 'Ae7', comment: 'Desclava el caballo y prepara el enroque corto.' },
    ],
  },
  {
    id: 'op-caro-kann-b10',
    eco: 'B10',
    name: 'Defensa Caro-Kann',
    category: 'Semiabiertas',
    playerColor: 'b',
    summary:
      'Reconocida por su solidez posicional: permite desafiar e4 con ...d5 sin encerrar al alfil de c8.',
    keyIdeas: [
      'Sacar el alfil de c8 a f5 o g4 antes de jugar ...e6.',
      'Mantener una estructura sana de peones para el final.',
      'Contragolpear el centro con ...c5 en el medio juego.',
    ],
    trapWarning:
      'No juegues ...e6 antes de sacar tu alfil de c8, o perderás la principal ventaja frente a la Francesa.',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Salida clásica con peón de rey.' },
      { uci: 'c7c6', san: 'c6', comment: 'Prepara ...d5 manteniendo libre la diagonal del alfil de c8.' },
      { uci: 'd2d4', san: 'd4', comment: 'Ocupa el centro completo.' },
      { uci: 'd7d5', san: 'd5', comment: 'Desafía el centro blanco con sólido apoyo en c6.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Defiende e4 y desarrolla.' },
      { uci: 'd5e4', san: 'dxe4', comment: 'Simplifica la tensión central.' },
      { uci: 'c3e4', san: 'Cxe4', comment: 'El caballo blanco centraliza.' },
      { uci: 'c8f5', san: 'Af5', comment: '¡Clave de la Caro-Kann! El alfil sale activamente antes de cerrar con ...e6.' },
    ],
  },
  {
    id: 'op-gambito-dama-d06',
    eco: 'D06',
    name: 'Gambito de Dama',
    category: 'Cerradas',
    playerColor: 'w',
    summary:
      'La piedra angular del ajedrez posicional tras 1.d4. El blanco ofrece temporalmente el peón c4 para dominar el centro.',
    keyIdeas: [
      'Presionar el punto d5 con c4, Cc3 y Ag5.',
      'Si las negras aceptan (2...dxc4), recuperar el peón con e3 y Axc4 obteniendo gran centro.',
      'Atacar la minoría de peones en el flanco de dama en estructuras Carlsbad.',
    ],
    trapWarning:
      'Como negras, intentar defender el peón de c4 con ...b5 y ...a6 suele fallar ante a4 y b3 (el gambito no es un regalo real).',
    moves: [
      { uci: 'd2d4', san: 'd4', comment: 'Controla e5 y c5 desde el inicio.' },
      { uci: 'd7d5', san: 'd5', comment: 'Frena la expansión central blanca.' },
      { uci: 'c2c4', san: 'c4', comment: 'El Gambito de Dama: desvía el peón central de d5.' },
      { uci: 'e7e6', san: 'e6', comment: 'Gambito de Dama Rehusado: defensa sólida de d5.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Incrementa la presión sobre d5.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Refuerza d5 y prepara el enroque.' },
      { uci: 'c1g5', san: 'Ag5', comment: 'Clava al defensor de d5.' },
      { uci: 'f8e7', san: 'Ae7', comment: 'Desclava y prepara ...O-O.' },
    ],
  },
  {
    id: 'op-sistema-londres-d02',
    eco: 'D02',
    name: 'Sistema Londres',
    category: 'Cerradas',
    playerColor: 'w',
    summary:
      'Sistema universal, sólido y fácil de recordar para blancas. El alfil sale a f4 antes de cerrar la cadena con e3 y c3.',
    keyIdeas: [
      'Formar la sólida pirámide de peones c3-d4-e3.',
      'Ubicar el alfil en f4 (y retroceder a g3 si es atacado).',
      'Instalar un caballo en e5 apoyado por f4 o iniciar ataque al enroque.',
    ],
    trapWarning:
      'Si las negras juegan ...c5 y ...Db6 rápido, debes proteger b2 (a menudo con Db3 o Dc1) antes de descuidar el flanco de dama.',
    moves: [
      { uci: 'd2d4', san: 'd4', comment: 'Toma del centro con peón de dama.' },
      { uci: 'd7d5', san: 'd5', comment: 'Respuesta simétrica.' },
      { uci: 'c1f4', san: 'Af4', comment: 'Jugada emblemática del Sistema Londres: activa el alfil fuera de la cadena.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Desarrollo natural.' },
      { uci: 'e2e3', san: 'e3', comment: 'Sostiene d4 y abre camino al alfil de f1.' },
      { uci: 'c7c5', san: 'c5', comment: 'Las negras desafían el centro.' },
      { uci: 'c2c3', san: 'c3', comment: 'Completa la sólida estructura triangular c3-d4-e3.' },
      { uci: 'b8c6', san: 'Cc6', comment: 'Desarrolla y presiona d4.' },
      { uci: 'b1d2', san: 'Cd2', comment: 'Apoya e4 y evita obstruir el peón c.' },
    ],
  },
  {
    id: 'op-india-rey-e60',
    eco: 'E60',
    name: 'Defensa India de Rey',
    category: 'Indias y Flanco',
    playerColor: 'b',
    summary:
      'Defensa hipermoderna y explosiva contra 1.d4. Las negras ceden el centro para luego atacarlo y lanzar una avalancha sobre el rey blanco.',
    keyIdeas: [
      'Fianchetto del alfil de rey en g7 apuntando a la gran diagonal.',
      'Ruptura central con ...e5 (o ...c5).',
      'Cuando el centro se cierra con d5, atacar el flanco de rey con ...f5-f4 y ...g5.',
    ],
    trapWarning:
      'Si el blanco consolida el flanco de dama más rápido de lo que avanzas en el flanco de rey, tu rey puede quedar sin defensa.',
    moves: [
      { uci: 'd2d4', san: 'd4', comment: 'Inicio cerrado de las blancas.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Impide 2.e4 inmediato.' },
      { uci: 'c2c4', san: 'c4', comment: 'Gana espacio en el flanco de dama.' },
      { uci: 'g7g6', san: 'g6', comment: 'Prepara el fianchetto en g7.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Refuerza la ruptura e4.' },
      { uci: 'f8g7', san: 'Ag7', comment: 'El poderoso alfil indio domina la gran diagonal.' },
      { uci: 'e2e4', san: 'e4', comment: 'Las blancas construyen un gran centro.' },
      { uci: 'd7d6', san: 'd6', comment: 'Controla e5 para preparar la ruptura.' },
      { uci: 'g1f3', san: 'Cf3', comment: 'Desarrollo clásico.' },
      { uci: 'e8g8', san: 'O-O', comment: 'Enroque seguro antes de golpear el centro con ...e5.' },
    ],
  },
  {
    id: 'op-gambito-rey-c30',
    eco: 'C30',
    name: 'Gambito de Rey',
    category: 'Gambitos',
    playerColor: 'w',
    summary:
      'El gambito romántico por excelencia. Sacrifica el peón de f4 en la jugada 2 para abrir la columna f y demoler el centro negro.',
    keyIdeas: [
      'Desviar el peón negro de e5 para construir d4.',
      'Abrir la columna f tras el enroque corto para atacar f7.',
      'Desarrollo vertiginoso de piezas sobre el rey negro.',
    ],
    trapWarning:
      'La diagonal e1-h4 queda debilitada: no permitas ...Dh4+ sin tener una respuesta lista (en el Gambito aceptado, 3.Cf3 evita el jaque).',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Apertura abierta.' },
      { uci: 'e7e5', san: 'e5', comment: 'Respuesta simétrica.' },
      { uci: 'f2f4', san: 'f4', comment: '¡Gambito de Rey! Ofrece un peón por iniciativa y columna f.' },
      { uci: 'e5f4', san: 'exf4', comment: 'Gambito aceptado.' },
      { uci: 'g1f3', san: 'Cf3', comment: 'Detiene inmediatamente el molesto jaque ...Dh4+.' },
      { uci: 'g7g5', san: 'g5', comment: 'Las negras intentan aferrarse al peón extra.' },
      { uci: 'f1c4', san: 'Ac4', comment: 'Apunta a f7 preparando ataques tácticos rápidos.' },
      { uci: 'g5g4', san: 'g4', comment: 'Expulsa al caballo, dando paso al famoso Gambito Muzio o a complicaciones agudas.' },
    ],
  },
  {
    id: 'op-escandinava-b01',
    eco: 'B01',
    name: 'Defensa Escandinava',
    category: 'Semiabiertas',
    playerColor: 'b',
    summary:
      'Respuesta directa y práctica ante 1.e4: golpea el centro en la jugada 1 para conseguir posiciones claras y sin sorpresas teóricas.',
    keyIdeas: [
      'Abrir inmediatamente el centro en d5.',
      'Retirar la dama a a5 o d6 (o jugar 2...Cf6) manteniendo estructura sólida c6-e6.',
      'Activar el alfil de c8 hacia f5 o g4 fuera de la cadena de peones.',
    ],
    trapWarning:
      'Tras 2.exd5 Dxd5 3.Cc3, no pierdas demasiados tiempos moviendo la dama innecesariamente.',
    moves: [
      { uci: 'e2e4', san: 'e4', comment: 'Blancas ocupan el centro.' },
      { uci: 'd7d5', san: 'd5', comment: 'Defensa Escandinava: desafío inmediato al peón de e4.' },
      { uci: 'e4d5', san: 'exd5', comment: 'La respuesta principal blanca.' },
      { uci: 'd8d5', san: 'Dxd5', comment: 'Recupera de inmediato el peón.' },
      { uci: 'b1c3', san: 'Cc3', comment: 'Gana un tiempo atacando la dama negra.' },
      { uci: 'd5a5', san: 'Da5', comment: 'Retirada clásica manteniendo presión sobre la cuarta fila.' },
      { uci: 'd2d4', san: 'd4', comment: 'Blancas toman el centro.' },
      { uci: 'g8f6', san: 'Cf6', comment: 'Desarrolla el caballo y controla e4.' },
    ],
  },
];
