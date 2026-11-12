// Formattazione **solo a video** dei numeri salvati nel formato unico "+<cifre>" dal backend
// (le-gole-be/users/telefono.py): "+393334528903" → "+39 333 452 8903". Il valore resta quello
// grezzo ovunque serva davvero (link `tel:`, ricerche, payload).
//
// - Cellulare italiano (+39 3…): gruppi 3-3-resto, come lo si detta a voce.
// - Fisso italiano (+39 0…): solo lo spazio dopo il prefisso; i prefissi di zona hanno lunghezze
//   diverse (02, 06, 0746) e un raggruppamento sbagliato sarebbe peggio di nessuno.
// - Straniero o non riconoscibile: invariato (la lunghezza del prefisso internazionale non si
//   ricava dalle cifre).
export function formatTelefono(telefono: string | null | undefined): string {
  if (!telefono) return '';
  const italiano = /^\+39(\d+)$/.exec(telefono);
  if (!italiano) return telefono;

  const numero = italiano[1];
  if (numero.startsWith('3') && numero.length > 6) {
    return `+39 ${numero.slice(0, 3)} ${numero.slice(3, 6)} ${numero.slice(6)}`;
  }
  return `+39 ${numero}`;
}
