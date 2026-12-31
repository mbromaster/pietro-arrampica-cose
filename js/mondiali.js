// BLOCCHI DA COPPA DEL MONDO. Disegnati da zero, con le quattro famiglie di movimenti che si vedono nelle finali: placca, rincorsa, potenza, coordinazione.
// s = metri lungo il settore, h = altezza da terra. macro = volumi e prese grandi, ognuna con i suoi punti: { nome: [da dove si guarda, a, b, tipo, misura, giro, altro] }
// beta = dove vanno i piedi [sinistro, destro] quando la mano arriva su quella presa. via = la salita pensata da chi ha tracciato: [mano, presa], ['due', presa], ['corsa', mano, presa]
const cuneo = (l, su, giu, z, st = .72) => ({ base: [[-l, -giu], [l, -giu], [l * .84, su], [-l * .84, su]], cima: [[-l * st, su * .30, z], [l * st, su * .30, z], [l * st, su * .42, z * .985], [-l * st, su * .42, z * .985]] });
const P = 'volume', BO = { bordo: true };
export const MONDIALI = [
  { num: 1, nome: 'Equilibrio', testo: 'Stai sui piedi e appoggia i palmi dove vedi la magnesite', stile: 'Placca', parete: 'placca', col: 'giallo', prima: 1, zona: 'p4',
    macro: [
      { n: 'D1', f: 'cupola', p: { r: .34, d: .25, anello: .09 }, s: 1.22, h: .62, col: ['nero', 'giallo'], punti: { a: ['sopra', 0, .12, P, .5] } },
      { n: 'D2', f: 'cupola', p: { r: .29, d: .22, anello: .09 }, s: 2.32, h: 1.02, col: ['nero', 'giallo'], punti: { a: ['sopra', 0, .11, P, .5] } },
      { n: 'C1', f: 'prisma', p: cuneo(.52, .17, .42, .30), s: 1.52, h: 2.16, col: ['giallo', 'nero', 'giallo'], righe: [.9, .16], punti: { sx: ['sopra', -.26, .16, 'svaso', .8, 0, { targa: [0, -.15, .14] }], dx: ['sopra', .26, .16, 'svaso', .8, 0, { targa: [0, -.15, .14] }] } },
      { n: 'V1', f: 'piramide', p: { base: [[-.62, -.34], [.56, -.44], [.70, .10], [.05, .42], [-.52, .16]], cima: [.12, .02, .34] }, s: 3.60, h: 1.42, col: ['facce'], punti: { a: ['sopra', .06, .17, P, .5], b: ['sopra', -.30, .10, P, .5] } },
      { n: 'V2', f: 'piramide', p: { base: [[-.50, -.36], [.40, -.50], [.62, .22], [-.18, .46]], cima: [.08, .08, .30] }, s: 3.30, h: 2.92, col: ['bordi'], punti: { a: ['fronte', -.12, .26, 'svaso', .9], b: ['sopra', .24, .10, P, .5] } },
      { n: 'L1', f: 'luna', p: { R: .62, a: .52, g: .10, d: .15 }, s: 3.86, h: 3.50, col: ['giallo', 'nero'], punti: { a: ['sopra', 0, .10, 'giuga', .5, 0, BO] } },
      { n: 'T', f: 'cupola', p: { r: .36, d: .22, foro: .12 }, s: 3.28, h: 4.02, col: ['giallo', 'nero'], punti: { sx: ['fronte', -.15, .25, 'svaso', .9, .2], dx: ['fronte', .15, .25, 'svaso', .9, -.2] } }],
    prese: [['p2', 2.28, 2.42, 'palmo'], ['p3', 1.98, 2.66, 'palmo'], ['p4', 3.02, 2.58, 'tacca', 1.1], ['f1', 1.80, .84, 'piede', 1.3], ['f2', 2.86, 1.62, 'piede', 1.3], ['f3', 3.92, 2.18, 'piede', 1.3]],
    mani: ['C1.sx', 'C1.dx', 'p2', 'p3', 'p4', 'V2.a', 'L1.a', 'T.sx', 'T.dx'], coppie: [['T.sx', 'T.dx']], top: ['T.sx', 'T.dx'], piedi: ['D1.a', 'f1', 'D2.a', 'V1.a', 'V1.b', 'f2', 'f3', 'V2.b'],
    beta: { 'C1.dx': ['D1.a', 'f1'], p2: ['f1', 'D2.a'], p3: ['f1', 'D2.a'], p4: ['D2.a', 'V1.b'], 'V2.a': ['f2', 'V1.a'], 'L1.a': ['V1.a', 'f3'], 'T.sx': ['V2.b', 'f3'], 'T.dx': ['V2.b', undefined] },
    via: [[1, 'p2'], [0, 'p3'], [1, 'p4'], [0, 'V2.a'], [1, 'L1.a'], [0, 'T.sx'], [1, 'T.dx']] },

  { num: 2, nome: 'Rincorsa', stile: 'Corsa e salto', parete: 'spigolo', col: 'rosso', prima: 1, zona: 'H1.a', da: [.30, 1.30],
    corsa: { passi: [[[.80, 1.02], 0], ['K1.a', 1], ['K2.a', 0]], una: .85, due: .5 },
    macro: [
      { n: 'K1', f: 'prisma', p: cuneo(.40, .20, .34, .42, .60), s: 1.52, h: .74, col: ['nero', 'rosso', 'nero'], righe: [.7, .15], punti: { a: ['sopra', 0, .24, P, .5] } },
      { n: 'K2', f: 'cupola', p: { r: .36, d: .34, anello: .08 }, s: 2.36, h: .92, col: ['nero', 'rosso'], punti: { a: ['sopra', 0, .16, P, .5] } },
      { n: 'H1', f: 'luna', p: { R: .34, a: .50, g: .085, d: .16 }, s: 3.28, h: 3.05, col: ['rosso', 'nero'], punti: { a: ['sopra', 0, .10, 'giuga', .5, 0, BO] } },
      { n: 'H2', f: 'goccia', p: { a: .30, b: .19, d: .20, piega: .5, punta: .2 }, s: 2.66, h: 3.22, gira: .25, col: ['rosso', 'nero'], punti: { a: ['fronte', .02, .13, 'svaso', .8] } },
      { n: 'V1', f: 'piramide', p: { base: [[-.55, -.30], [.50, -.42], [.62, .16], [-.35, .36]], cima: [.05, .02, .26] }, s: 3.05, h: 1.72, col: ['facce'], punti: { a: ['sopra', -.18, .12, P, .5], b: ['sopra', .30, .10, P, .5] } },
      { n: 'T', f: 'goccia', p: { a: .42, b: .25, d: .24, piega: .45, punta: .15 }, s: 3.72, h: 4.08, col: ['rosso', 'nero'], punti: { sx: ['fronte', -.17, .17, 'svaso', .9], dx: ['fronte', .17, .19, 'svaso', .9] } }],
    prese: [['q1', 3.80, 3.40, 'pinza', 1.2, -.3], ['q2', 3.16, 3.72, 'tacca', 1.2], ['f1', 3.86, 2.20, 'piede', 1.3], ['f2', 3.30, 2.42, 'piede', 1.3], ['f3', 2.62, 2.10, 'piede', 1.3]],
    mani: ['H1.a', 'H2.a', 'q1', 'q2', 'T.dx', 'T.sx'], coppie: [['T.sx', 'T.dx']], top: ['T.sx', 'T.dx'], piedi: ['K1.a', 'K2.a', 'V1.a', 'V1.b', 'f1', 'f2', 'f3'],
    beta: { 'H1.a': ['V1.a', 'V1.b'], 'H2.a': ['V1.a', 'V1.b'], q1: ['V1.b', 'f1'], q2: ['V1.b', 'f1'], 'T.dx': ['f2', 'f1'], 'T.sx': ['f2', 'f1'] },
    via: [['corsa', 1, 'H1.a'], [0, 'H2.a'], [1, 'q1'], [0, 'q2'], [1, 'T.dx'], [0, 'T.sx']] },

  { num: 3, nome: 'Compressione', testo: 'Stringi il volume, poi lancia con due mani verso la mezzaluna', stile: 'Potenza', parete: 'strapiombo', col: 'verde', prima: 1, zona: 'L.dx',
    macro: [
      { n: 'F', f: 'prisma', p: { base: [[-.27, -.72], [.27, -.72], [.23, .70], [-.23, .70]], cima: [[-.28, -.60, .27], [.28, -.60, .27], [.23, .60, .31], [-.23, .60, .31]] }, s: 2.62, h: 1.72, col: ['verde', 'nero'], righe: [1.25, .22, 0, true], punti: { sx1: ['sx', -.26, .17, 'svaso', .8, 0, { targa: [-.17, .02] }], dx1: ['dx', -.18, .17, 'svaso', .8, 0, { targa: [.17, .02] }], dx2: ['dx', .26, .19, 'svaso', .8], sx2: ['sx', .36, .19, 'svaso', .8] } },
      { n: 'G', f: 'cupola', p: { r: .34, d: .24, anello: .09 }, s: 3.52, h: 1.42, col: ['nero', 'verde'], punti: { t: ['fronte', -.06, .27, P, .5, 0, { gancio: 'tallone', dir: [.55, .62, .56] }] } },
      { n: 'V1', f: 'piramide', p: { base: [[-.50, -.24], [.44, -.30], [.50, .14], [-.30, .26]], cima: [.02, .02, .22] }, s: 2.0, h: .72, col: ['facce'], punti: { a: ['sopra', .06, .10, P, .5] } },
      { n: 'L', f: 'luna', p: { R: 1.0, a: .52, g: .13, d: .20 }, s: 2.66, h: 3.24, col: ['verde', 'nero'], punti: { sx: ['sopra', -.20, .13, 'giuga', .5, 0, BO], dx: ['sopra', .20, .13, 'giuga', .5, 0, { bordo: true, targa: [-.20, -.33, .03] }] } },
      { n: 'T', f: 'cupola', p: { r: .33, d: .22, foro: .11 }, s: 3.20, h: 4.24, col: ['verde', 'nero'], punti: { sx: ['fronte', -.13, .23, 'svaso', .9, .2], dx: ['fronte', .13, .23, 'svaso', .9, -.2] } }],
    prese: [['m1', 3.36, 3.62, 'pinza', 1.2, -.2], ['m2', 2.70, 3.86, 'giuga', 1], ['f1', 3.02, .80, 'piede', 1.3], ['f2', 2.05, 1.38, 'piede', 1.3], ['f3', 2.30, 2.62, 'piede', 1.3], ['f4', 3.25, 2.72, 'piede', 1.3]],
    mani: ['F.sx1', 'F.dx1', 'F.dx2', 'F.sx2', 'L.dx', 'L.sx', 'm1', 'm2', 'T.dx', 'T.sx'], coppie: [['L.sx', 'L.dx'], ['T.sx', 'T.dx']], top: ['T.sx', 'T.dx'], piedi: ['V1.a', 'f1', 'f2', 'G.t', 'f3', 'f4'],
    beta: { 'F.dx1': ['V1.a', 'f1'], 'F.dx2': ['V1.a', 'G.t'], 'F.sx2': ['f2', 'G.t'], 'L.dx': ['f3', 'f4'], 'L.sx': ['f3', 'f4'], m1: ['f3', 'f4'], m2: ['f3', 'f4'] },
    via: [[1, 'F.dx2'], [0, 'F.sx2'], ['due', 'L.dx'], [1, 'm1'], [0, 'm2'], [1, 'T.dx'], [0, 'T.sx']] },

  { num: 4, nome: 'Coordinazione', testo: 'Gancio di punta, lancio di lato con una mano, arrivo con due', stile: 'Ganci e slanci', parete: 'prua', col: 'viola', prima: 1, zona: 'S1.a',
    macro: [
      { n: 'V1', f: 'piramide', p: { base: [[-.52, -.22], [.46, -.28], [.52, .14], [-.34, .24]], cima: [0, .02, .22] }, s: 1.55, h: .62, col: ['facce'], punti: { a: ['sopra', -.20, .10, P, .5], b: ['sopra', .24, .09, P, .5] } },
      { n: 'R1', f: 'pillola', p: { l: .62, g: .10, d: .15 }, s: 2.20, h: 1.88, gira: .18, col: ['viola'], punti: { a: ['sopra', .17, .09, 'giuga', .5, 0, BO], b: ['sopra', -.17, .09, 'giuga', .5, 0, BO] } },
      { n: 'U', f: 'piramide', p: { base: [[-.36, -.40], [.34, -.30], [.40, .28], [-.30, .38]], cima: [.02, 0, .28] }, s: 3.06, h: 1.40, col: ['bordi'], punti: { p: ['dx', .06, .10, P, .5, 0, { gancio: 'punta', dir: [.25, .35, .90] }], a: ['sopra', 0, .12, P, .5] } },
      { n: 'S1', f: 'luna', p: { R: .40, a: .50, g: .09, d: .17 }, s: 3.36, h: 2.08, col: ['viola', 'nero'], punti: { a: ['sopra', 0, .11, 'giuga', .5, 0, BO] } },
      { n: 'T', f: 'prisma', p: cuneo(.62, .20, .30, .26, .80), s: 3.02, h: 3.66, col: ['viola', 'nero', 'viola'], righe: [2.2, .18], punti: { sx: ['sopra', -.24, .14, 'giuga', .5, 0, BO], dx: ['sopra', .24, .14, 'giuga', .5, 0, { bordo: true, targa: [-.24, -.13, .13] }] } }],
    prese: [['a', 1.40, 1.44, 'giuga', 1.1], ['b', 1.86, 1.52, 'giuga', 1.1], ['s2', 2.90, 2.12, 'giuga', 1.1], ['f1', 2.30, 1.02, 'piede', 1.3], ['f2', 3.95, 1.24, 'piede', 1.3]],
    mani: ['a', 'b', 'R1.a', 'R1.b', 'S1.a', 's2', 'T.dx', 'T.sx'], coppie: [['T.sx', 'T.dx']], top: ['T.sx', 'T.dx'], piedi: ['V1.a', 'V1.b', 'f1', 'U.p', 'U.a', 'f2'],
    beta: { b: ['V1.a', 'V1.b'], 'R1.a': ['V1.b', 'f1'], 'R1.b': ['f1', 'U.p'], 'S1.a': ['U.a', 'f2'], s2: ['U.a', 'f2'] },
    via: [[1, 'R1.a'], [0, 'R1.b'], [1, 'S1.a'], [0, 's2'], ['due', 'T.dx']] },
];
