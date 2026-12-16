// Adatta al DOM le props che Text e Heading di gluestack ricevono scritte per React Native: sul
// web sono <span>/<h*> che girano tutto all'elemento HTML.

// Props di testo solo native: React segnalerebbe un attributo sconosciuto. Si scartano senza
// tradurle: sul web non hanno effetto, come prima.
const PROPS_SOLO_NATIVE = [
  'allowFontScaling',
  'maxFontSizeMultiplier',
  'minimumFontScale',
  'adjustsFontSizeToFit',
  'numberOfLines',
  'ellipsizeMode',
] as const;

export function senzaPropsSoloNative<T extends object>(props: T): T {
  const resto: Record<string, unknown> = { ...(props as Record<string, unknown>) };
  for (const chiave of PROPS_SOLO_NATIVE) delete resto[chiave];
  // `lineHeight: 14` su nativo sono 14px, nel DOM un numero senza unità è un moltiplicatore
  // (14 × font-size): la riga diventava altissima. Qui torna in pixel, come su nativo.
  const stile = resto.style as Record<string, unknown> | undefined;
  if (stile && !Array.isArray(stile) && typeof stile.lineHeight === 'number') {
    resto.style = { ...stile, lineHeight: `${stile.lineHeight}px` };
  }
  return resto as T;
}
