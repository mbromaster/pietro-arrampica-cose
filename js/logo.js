// IL LOGO del gioco come immagine, pronto per essere disegnato su maglia e insegne. Se manca, chi lo usa scrive il nome a lettere
const carica = f => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = f; });
export const LOGO = { grande: null, largo: null, pronto: null };
LOGO.pronto = Promise.all([carica('img/logo.webp'), carica('img/logo-largo.webp')]).then(([g, l]) => { LOGO.grande = g; LOGO.largo = l; });
