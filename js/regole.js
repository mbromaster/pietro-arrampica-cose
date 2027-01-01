// REGOLE DI GARA: tutti i numeri del regolamento stanno qui, così si aggiornano in un punto solo.
// Fonti: FASI, Regolamento agonistico 2026 (Boulder, artt. 1-13) e Regolamento agonistico giovanile 2026 (art. 17); per il regionale a raduno, bando Veneto Boulder Cup 2026.
export const ANNO = 2026;
export const PUNTI = { top: 25, zona: 10, tentativo: .1 };      // si prende il risultato migliore, meno 0,1 per ogni tentativo fallito prima di ottenerlo
// prima di ogni gara si sceglie come finisce un blocco: 0 = a tempo (4 minuti, tentativi liberi), 1 = a tentativi (5, senza orologio). Il regolamento darebbe 5 minuti in qualifica e in semifinale: qui sono 4 in tutti i turni
export const LIMITI = { tempo: 240, tentativi: 5, nomi: ['A tempo', 'A tentativi'], note: ['4 minuti per blocco, tentativi liberi', '5 tentativi per blocco, senza orologio'] };
// tempi in secondi. passano = posti per il turno dopo; a pari merito si arriva fino a max, altrimenti si scende fino a min
const Q5 = { id: 'qualifica', nome: 'Qualifica', blocchi: 5, modo: 'rotazione', prepara: 15, tempo: LIMITI.tempo, riposo: LIMITI.tempo }, FIN = { id: 'finale', nome: 'Finale', blocchi: 4, modo: 'finale', prepara: 15, tempo: LIMITI.tempo, osserva: 120 };
export const FORMATI = {
  regionale: { nome: 'Regionale a raduno', atleti: 24, turni: [{ id: 'raduno', nome: 'Raduno', blocchi: 10, modo: 'raduno', prepara: 15, tempo: 7200, tentativi: 5, passano: 8, max: 10, min: 6 }, FIN] },
  giovanile: { nome: 'Giovanile', atleti: 30, turni: [{ ...Q5, flash: true, passano: 8, max: 10, min: 6 }, FIN] },
  mondiale: { nome: 'Internazionale', atleti: 40, turni: [{ ...Q5, passano: 24, max: 40, min: 24 }, { ...Q5, id: 'semifinale', nome: 'Semifinale', blocchi: 4, passano: 8, max: 10, min: 6 }, FIN] },
  nazionale: { nome: 'Nazionale assoluta', atleti: 40, turni: [{ ...Q5, passano: 24, max: 40, min: 24 }, { ...Q5, id: 'semifinale', nome: 'Semifinale', blocchi: 4, passano: 8, max: 10, min: 6 }, FIN] },
};
// le gare, dalla più facile alla più difficile: formato, blocchi e forza degli avversari (0-100, la stessa scala della forza di Pietro).
// arena = blocchi in stile Coppa del Mondo, sul palco o sulla parete da gara in palestra. liv = scalino di difficoltà; dur = quanto si stancano in più le mani in prima persona, dove si sale molto più in fretta che dalla vista allenatore
export const LIVELLI = ['', 'facile', 'medio', 'difficile', 'molto difficile', 'estremo'];
export const GARE = {
  regionale: { nome: 'Campionato regionale', formato: 'regionale', set: ['R1+R2', 'R3'], forza: [31, 11], liv: 1, dur: 1 },
  giovanile: { nome: 'Coppa Italia giovanile', formato: 'giovanile', scena: 1, set: ['G1', 'G2'], forza: [51, 8], arena: true, liv: 2, dur: 1.25 },
  coppa: { nome: 'Coppa Italia', formato: 'nazionale', scena: 1, set: ['C1', 'C2', 'C3'], forza: [60, 8], arena: true, liv: 3, dur: 1.4 },
  campionato: { nome: 'Campionato Italiano', formato: 'nazionale', scena: 2, set: ['I1', 'I2', 'I3'], forza: [73, 7.5], arena: true, liv: 4, dur: 1.55 },
  mondiale: { nome: 'Coppa del Mondo', formato: 'mondiale', scena: 3, set: ['M1', 'M2', 'M3'], forza: [82, 6], arena: true, mondo: true, liv: 5, dur: 1.6 },
};
export const TAPPE = [{ gara: 'regionale', serve: 8, testo: 'Entra tra i primi 8 per passare alla Coppa Italia' }, { gara: 'coppa', serve: 24, testo: 'Arriva in semifinale (primi 24) per passare al Campionato Italiano' }, { gara: 'campionato', serve: 8, testo: 'Entra in finale (primi 8) per andare in Coppa del Mondo' }, { gara: 'mondiale', serve: 3, testo: 'Punta al podio della Coppa del Mondo' }];
export const BREVI = { riposo: 40, osserva: 45, raduno: 2400 };          // tempi accorciati: quelli sui blocchi restano veri
const r1 = x => Math.round(x * 10) / 10;

// esito di un blocco: { top: tentativo in cui è riuscito (0 = no), zona: idem, tent: tentativi fatti }
export const punti = e => !e ? 0 : e.top ? r1(PUNTI.top - PUNTI.tentativo * (e.top - 1)) : e.zona ? r1(PUNTI.zona - PUNTI.tentativo * (e.zona - 1)) : 0;
export function somma(esiti) { const s = { punti: 0, top: 0, zone: 0, tTop: 0, tZona: 0 }; for (const e of esiti || []) { if (!e) continue; s.punti += punti(e); if (e.top) { s.top++; s.tTop += e.top; } if (e.top || e.zona) { s.zone++; s.tZona += e.zona || e.top; } } s.punti = r1(s.punti); return s; }
// classifica di un turno. prec(atleta) = posizione nel turno precedente (o null). Spareggi: turno precedente, meno tentativi per i top, meno tentativi per le zone, poi pari merito
export function classifica(atleti, turno, { prec = null, giovanile = false, finale = false } = {}) {
  const L = atleti.map(a => ({ a, s: somma(a.esiti[turno]), p: prec ? prec(a) : null })); const primi = (x, n) => (x.a.esiti[turno] || []).filter(e => e?.top === n).length;
  const cfr = (x, y) => y.s.punti - x.s.punti || (x.p !== null && y.p !== null ? x.p - y.p : 0) || (giovanile && finale ? 0 : x.s.tTop - y.s.tTop || x.s.tZona - y.s.tZona);
  L.sort((x, y) => cfr(x, y)); L.forEach((x, i) => { x.pos = i && cfr(L[i - 1], x) === 0 ? L[i - 1].pos : i + 1; });
  if (giovanile && finale) { const t = L.filter(x => x.pos === 1); if (t.length > 1) { const c = (x, y) => { for (let n = 1; n < 12; n++) { const d = primi(y, n) - primi(x, n); if (d) return d; } return 0; }; t.sort(c); t.forEach((x, i) => { L[i] = x; x.pos = i && c(t[i - 1], x) === 0 ? t[i - 1].pos : i + 1; }); } }
  return L;
}
// chi passa il turno
export function qualificati(L, t) {
  const n = t.passano; if (L.length <= n) return L.slice(); let k = n; if (L[n].pos === L[n - 1].pos) { const p = L[n].pos, su = L.filter(x => x.pos <= p).length, giu = L.filter(x => x.pos < p).length; k = su <= (t.max ?? n) ? su : giu >= (t.min ?? 1) ? giu : n; } return L.slice(0, k);
}

// ---- avversari inventati
const NOMI = { m: ['Luca', 'Andrea', 'Matteo', 'Davide', 'Simone', 'Nicola', 'Elia', 'Tommaso', 'Giacomo', 'Samuele', 'Riccardo', 'Michele', 'Leonardo', 'Filippo', 'Gabriele', 'Enrico', 'Alessio', 'Daniele', 'Emanuele', 'Marco'], f: ['Giulia', 'Sara', 'Anna', 'Chiara', 'Elena', 'Marta', 'Alice', 'Irene', 'Laura', 'Camilla', 'Beatrice', 'Sofia', 'Greta', 'Noemi', 'Ilaria', 'Viola', 'Emma', 'Lucia', 'Paola', 'Bianca'] };
const COGNOMI = ['Svasini', 'Strapiombi', 'Diedrotti', 'Spigolari', 'Magnesani', 'Tallonati', 'Placchetti', 'Roccafinta', 'Appoggioni', 'Lanciarelli', 'Incastroni', 'Tacchignoli', 'Pinzauti Forti', 'Bloccardi', 'Materassini', 'Crepaccioli', 'Fessurotti', 'Cengiari', 'Moschettoni', 'Ghiaionati', 'Pendiosi', 'Vettacorta', 'Mughettari', 'Traversoni', 'Listellotti', 'Gessati Lunghi', 'Appigliati', 'Sassofermo', 'Dorsalini', 'Quotabassa'];
// in Coppa del Mondo gli avversari arrivano da tutto il mondo: nomi e cognomi inventati, con la sigla della nazione
const ESTERI = [['FRA', 'Bastien,Lucien,Maxence,Corentin', 'Margot,Clémence,Solène,Apolline', 'Rocheval,Dalleret,Grimpaud,Falaisier'], ['JPN', 'Haruki,Kenta,Daisuke,Riku', 'Hinata,Mizuki,Ayumi,Nanami', 'Iwanobori,Kabeyama,Takaishi,Ganzuka'], ['SLO', 'Matej,Blaž,Rok,Žan', 'Neža,Tjaša,Maja,Katja', 'Skalnik,Previsar,Oprimek,Stenar'], ['AUT', 'Lukas,Florian,Moritz,Stefan', 'Lena,Magdalena,Theresa,Hannah', 'Griffinger,Felsenegger,Plattner Wand,Kletterhuber'], ['GER', 'Jonas,Niklas,Felix,Tim', 'Leonie,Johanna,Frieda,Paula', 'Steilmann,Kantenberg,Magnesmeier,Überhangl'], ['USA', 'Tyler,Mason,Colton,Wyatt', 'Madison,Savannah,Hailey,Peyton', 'Cragwell,Sloperton,Boulderstone,Highstep'], ['GBR', 'Callum,Oliver,Rhys,Alfie', 'Imogen,Poppy,Freya,Niamh', 'Gritsworth,Arete-Jones,Crimpley,Heelhook'], ['KOR', 'Minjun,Seojun,Jiho,Dohyun', 'Jiwoo,Seoyeon,Hayun,Minseo', 'Bawi,Amnam,Jeolbyeok,Seungban'], ['ESP', 'Iker,Pablo,Unai,Mateo', 'Lucía,Ainhoa,Nerea,Carmen', 'Rocamora Alta,Presagrande,Desplomez,Magnesiano'], ['BEL', 'Wout,Senne,Lander,Jarne', 'Lotte,Fien,Noor,Amber', 'Klimmans,Van der Greep,Rotsaert,Steenwand'], ['SUI', 'Reto,Beat,Urs,Nils', 'Annina,Seraina,Ladina,Flurina', 'Gipfelin,Bergwander,Felsli,Kletterli'], ['CZE', 'Vojtěch,Ondřej,Štěpán,Marek', 'Adéla,Barbora,Tereza,Eliška', 'Skalický Horní,Převisek,Chytal,Stěnař']].map(([n, m, f, c]) => ({ n, m: m.split(','), f: f.split(','), c: c.split(',') }));
export const caso = seme => { let s = Math.max(1, Math.floor(seme) % 2147483647); return () => (s = s * 16807 % 2147483647) / 2147483647; };
const gauss = r => Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(6.28318 * r());
export function creaAvversari(n, [media, sc], donne, r, mio, mondo) {
  const usati = new Set(), num = new Set([mio]), L = []; while (L.length < n) { const E = mondo && r() < .9 ? ESTERI[Math.floor(r() * ESTERI.length)] : null, nome = E ? `${E[donne ? 'f' : 'm'][Math.floor(r() * 4)]} ${E.c[Math.floor(r() * 4)]} (${E.n})` : NOMI[donne ? 'f' : 'm'][Math.floor(r() * 20)] + ' ' + COGNOMI[Math.floor(r() * COGNOMI.length)] + (mondo ? ' (ITA)' : ''); if (usati.has(nome)) continue; usati.add(nome); let p; do p = 1 + Math.floor(r() * 98); while (num.has(p)); num.add(p); L.push({ nome, pett: p, forza: Math.round(Math.max(6, Math.min(97, media + sc * gauss(r)))), alt: Math.round((donne ? 1.66 : 1.77) * 100 + 7 * gauss(r)) / 100, tinta: Math.floor(r() * 5), capelli: Math.floor(r() * 5), esiti: [] }); } return L;
}
const sig = x => 1 / (1 + Math.exp(-x));
// un avversario prova un blocco: ogni tentativo riesce con una probabilità che dipende da quanto la sua forza supera quella richiesta; provando si impara il blocco, ma ci si stanca
export function provaBlocco(a, b, r, { massimo = 6 } = {}) {
  const f = a.forza + 4.5 * gauss(r), e = { top: 0, zona: 0, tent: 0 }; for (let n = 1; n <= massimo; n++) { const imp = Math.min(3, n - 1) * 2.2 - Math.max(0, n - 3) * 2.6; e.tent = n; const z = r() < .93 * sig((f + imp - b.dz - 2) / 3.2), t = z && r() < .88 * sig((f + imp - b.dt - 2) / 3.2); if (z && !e.zona) e.zona = n; if (t) { e.top = n; break; } if (n > 2 && f < b.dz - 16 && r() < .5) break; } return e;
}
