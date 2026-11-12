import { Platform } from 'react-native';

// Su web basta aprire l'URL (il browser gestisce il download e il nome del file via
// Content-Disposition, deciso dal backend). Su nativo scarichiamo il file e apriamo il foglio di
// condivisione di sistema (expo-sharing): qui il nome lo sceglie l'app, `nomeFile` senza ".pdf".
export async function apriBigliettoPdf(url: string, nomeFile: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    return;
  }

  const [{ File, Paths }, Sharing] = await Promise.all([
    import('expo-file-system'),
    import('expo-sharing'),
  ]);

  const destinazione = new File(Paths.cache, `${nomeFile}.pdf`);
  const file = await File.downloadFileAsync(url, destinazione, { idempotent: true });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  }
}

export type TipoDocumento = 'biglietto-piscina' | 'biglietto-padel' | 'ricevuta-asporto';

// "biglietto-piscina-14-11-2026-10-30": tipo, data e ora invece dell'UUID della prenotazione, che
// il cliente vedeva come una sigla senza senso ("cdfe…"). Stesso formato del backend
// (`_nome_file`, le-gole-be/prenotazioni/views.py), che decide il nome sul web.
export function nomeFileDocumento(tipo: TipoDocumento, dataISO: string, ora: string): string {
  const [anno, mese, giorno] = dataISO.split('-');
  return `${tipo}-${giorno}-${mese}-${anno}-${ora.slice(0, 5).replace(':', '-')}`;
}
