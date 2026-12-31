// FRASI MOTIVAZIONALI: quando si cade l'allenatore dice la sua, con scritta e voce. Sono spente finché non le accende chi gioca
// nome della registrazione, scritta, scritta se gioca una donna, dove vale (muro = solo sulla parete 40°). Le registrazioni stanno in audio/frasi.bin, fatto come voci.bin, e si scaricano solo quando servono
export const FRASI = [
  ['zanca', 'È na zanca'],
  ['vomito', 'Che vomito'],
  ['trattore', 'Le tue scarpette so come le gomme di un trattore su una Ferrari da corsa'],
  ['intrap', 'L’arrampicata è intraprendenza'],
  ['alieno', 'Metti il tallone come un alieno'],
  ['euro', '10 euro'],
  ['lento', 'Sei lento', 'Sei lenta'],
  ['rigido', 'Sei rigido, rilassate', 'Sei rigida, rilassate'],
  ['magnare', 'Per quanto te tieni lo dovresti magnà'],
  ['baccala', 'Sei n’baccalà, no stoccafisso'],
  ['legno', 'Sé n’pezzo de legno'],
  ['cammello', 'Sé n’cammello'],
  ['cocciuto', 'Vedemo chi è più cocciuto'],
  ['metodo', 'Quando un metodo non funziona provane un altro'],
  ['piede', 'Se la presa è lontana il piede è basso'],
  ['te', 'Voi un tè? Parti.'],
  ['prosciutto', 'Sé n’prosciutto'],
  ['palo', 'Sei più rigido di un palo di cemento', 'Sei più rigida di un palo di cemento'],
  ['testa', 'Te taglio la testa'],
  ['modo', 'Tocca cambià modo de scalà'],
  ['zappa', 'Saresti un ottimo zappaterra', 'Saresti un’ottima zappaterra'],
  ['gradi', 'Te sei accorto che la parete è di 40 gradi?', 'Te sei accorta che la parete è di 40 gradi?', 'muro'],
  ['suo', 'È l’suo'],
  ['remi', 'I remi non te ce l’hanno dati?'],
  ['malore', 'A guardatte me viene un malore'],
  ['barche', 'So barche'],
  ['acqua', 'Quando usate l’acqua non ne abusate'],
  ['bene', 'L’acqua è un bene prezioso e lo sarà sempre di più'],
  ['mamma', 'Ma la mamma non te l’ha detto che non devi accettare le caramelle dagli sconosciuti?'],
  ['zoppo', 'Ma non lo sai che chi va con lo zoppo impara a zoppicare?'],
  ['sorcio', 'Di qui dentro c’è la tana del sorcio'],
  ['fisica', 'Stai sfidando le leggi della fisica'],
  ['destra', 'Manco la destra dalla sinistra'],
  ['macchina', 'Macchina spaventosa'],
  ['commento', 'Vuoi che commento?'],
  ['mimano', 'Quando me mimano come salgono me giro'],
  ['stracca', 'La stracca infinita'],
  ['speranze', 'C’ho perso le speranze'],
  ['mela', 'Ce vai moscio come na mela nel bosco sotto al sole tutto il giorno', 'Ce vai moscia come na mela nel bosco sotto al sole tutto il giorno'],
  ['orso', 'A pelle d’orso'],
  ['cipolle', 'Daglie Daglie anche le cipolle diventarono aie'],
  ['nutella', 'Anche la cioccolata non ha un bell’aspetto, specialmente la nutella'],
  ['latte', 'È inutile mungela tanto il latte non lo fa'],
  ['camomilla', 'Anche la camomilla se ne bevi 12 litri te fa male'],
  ['capocollo', 'Sei passivo come un capocollo appeso in soffitta', 'Sei passiva come un capocollo appeso in soffitta'],
  ['aglio', 'Pò capità che bruci l’aglio quando fai aglio olio e peperoncino e lo rimetti in padella'],
  ['diedri', 'Sui diedri ce poi lavorà, ce poi mandà na mail, ce poi magnà'],
  ['passere', 'Tocca scalà che non semo qui a guardà le passere'],
  ['vernice', 'È meglio guardà la vernice che s’asciuga'],
  ['piano', 'Chi va piano cade'],
  ['bastonata', 'Rilassate che te do na bastonata sulla schiena, te fo rilassà io'],
  ['tergi', 'Tu ce l’hai coordinati come i tergicristalli? (Le gambe)'],
  ['foglia', 'Sé moscio come na foglia de quercia il 15 gennaio', 'Sé moscia come na foglia de quercia il 15 gennaio'],
  ['trippa', 'Meglio faccia roscia che trippa moscia'],
  ['demente', 'Io so demente ma pure tu non stai messo meglio', 'Io so demente ma pure tu non stai messa meglio'],
  ['cane', 'Se l’mi cane da tartufo cacciava come scali tu l’evo abbandonato in autostrada'],
  ['speed', 'Fate schifo, no speed'],
  ['piscina', 'Se uno che non ha mai nuotato lo butti su una piscina se non affoga beve comunque na secchiata d’acqua'],
  ['contromano', 'Guidamo sempre contromano?'],
  ['mercalli', 'C’avemo Mercalli anche di qui'],
  ['frank', 'Me pari Frankenstein appena sveglio'],
  ['sorbino', 'I prosciutti finirono anche ta Sorbino'],
  ['circo', 'Quando hai iniziato a montare il circo io avevo già smontato il tendone'],
  ['legne', 'Se uno non ne sa niente glie poi anche dì che Cristo era morto de freddo e era l’padron delle legne'],
  ['pollo', 'Penso che un pollo d’allevamento c’ha più attenzione di voi'],
  ['gatti', 'Sennò andamo a gatti e garage'],
  ['problemi', 'Ah, tu è così che affronti i problemi ta la vita'],
  ['grillo', 'Ce credo che salti le prese, pari n’grillo'],
];
export class Frasi {
  constructor(io) { this.io = io; this.fila = []; this.ult = ''; this.dati = null; this.arriva = null; }
  get accese() { return !!this.io.op.val('frasi'); }
  // scarica le registrazioni la prima volta che servono
  prepara() {
    return this.arriva ||= fetch('audio/frasi.bin?v=151').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), D = {}; let p = 4 + n; for (const [f, l] of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) { D[f] = b.slice(p, p + l); p += l; } this.dati = D; }).catch(() => { this.arriva = null; });
  }
  // mescolate: si sentono tutte prima di ripeterne una
  pesca() {
    const vale = f => !f[3] || (f[3] === 'muro' && this.io.muro()); for (let g = 0; g < 2; g++) { const i = this.fila.findIndex(vale); if (i >= 0) return this.fila.splice(i, 1)[0]; const L = FRASI.slice(); for (let k = L.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; } if (L[0][0] === this.ult) L.push(L.shift()); this.fila = L; } return FRASI[0];
  }
  // una caduta vera: torna true se ha parlato lui, così la voce solita tace
  caduta() { if (!this.accese) return false; this.di(this.pesca()); return true; }
  di(f, scritta = true) {
    const d = this.io.donna() && f[2], t = d ? f[2] : f[1], id = d ? f[0] + '_d' : f[0]; this.ult = f[0]; if (scritta) this.io.msg.di(`«${t}»`, Math.max(3.2, 1.8 + t.length * .066)); this.prepara().then(() => this.io.audio.frase(this.dati?.[id]));
  }
  // appena accese: si sente subito com'è la voce
  prova() { this.di(FRASI.find(f => f[0] === 'cocciuto'), this.io.inGioco()); }
}
