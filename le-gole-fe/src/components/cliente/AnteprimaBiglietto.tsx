import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Heading } from '@/components/ui/heading';
import { Spinner } from '@/components/ui/spinner';
import { getAnteprimaBigliettoPadelUrl } from '../../services/padel';
import { getAnteprimaBigliettoUrl, getAnteprimaRicevutaUrl } from '../../services/prenotazioni';

export type TipoBiglietto = 'piscina' | 'padel' | 'asporto';

const URL_ANTEPRIMA: Record<TipoBiglietto, (prenotazioneId: string) => string> = {
  piscina: getAnteprimaBigliettoUrl,
  padel: getAnteprimaBigliettoPadelUrl,
  asporto: getAnteprimaRicevutaUrl,
};

// Titolo completo, articolo compreso: "del" + "ricevuta" dava "Anteprima del ricevuta".
const TITOLO: Record<TipoBiglietto, string> = {
  piscina: 'Anteprima del biglietto',
  padel: 'Anteprima del biglietto',
  asporto: 'Anteprima della ricevuta',
};

type Props = {
  tipo: TipoBiglietto;
  prenotazioneId?: string | null;
  /** Mostrato mentre carica e se il caricamento fallisce (l'anteprima è un di più, non blocca). */
  fallback?: React.ReactNode;
};

// Anteprima del biglietto nelle schermate di conferma: è la stessa pagina del PDF, resa come PNG
// dal backend (un'unica fonte, niente copia da tenere allineata) e mostrata con un normale
// `Image`, quindi identica su web, Android e iOS senza un visualizzatore PDF. L'endpoint è
// pubblico (l'UUID della prenotazione funge da segreto) e il PNG non passa da CORS perché è
// un'immagine, non una fetch. Se non si carica (rete, 503 per troppe richieste in coda) non
// mostra errori: resta il pulsante del PDF.
export function AnteprimaBiglietto({
  tipo,
  prenotazioneId,
  fallback = null,
}: Readonly<Props>) {
  // Proporzioni dell'immagine: l'altezza dipende dal contenuto (più righe, più alta), quindi si
  // leggono prima di disegnarla. `Image.getSize` la scarica una volta e la tiene in cache.
  const [rapporto, setRapporto] = useState<number | null>(null);
  const [fallito, setFallito] = useState(false);
  const uri = prenotazioneId ? URL_ANTEPRIMA[tipo](prenotazioneId) : null;

  useEffect(() => {
    if (!uri) return;
    let annullato = false;
    setRapporto(null);
    setFallito(false);
    Image.getSize(
      uri,
      (larghezza, altezza) => {
        if (!annullato) setRapporto(larghezza / altezza);
      },
      () => {
        if (!annullato) setFallito(true);
      }
    );
    return () => {
      annullato = true;
    };
  }, [uri]);

  if (!uri || fallito) return <>{fallback}</>;

  if (rapporto === null) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <View style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Spinner size="small" />
      </View>
    );
  }

  return (
    <View style={{ width: '100%', maxWidth: 448, alignSelf: 'center' }}>
      <Heading size="sm" className="mb-2 text-center">
        {TITOLO[tipo]}
      </Heading>
      <Image
        source={{ uri }}
        style={{ width: '100%', aspectRatio: rapporto, borderRadius: 10 }}
        resizeMode="contain"
        accessibilityLabel={TITOLO[tipo]}
        onError={() => setFallito(true)}
      />
    </View>
  );
}
