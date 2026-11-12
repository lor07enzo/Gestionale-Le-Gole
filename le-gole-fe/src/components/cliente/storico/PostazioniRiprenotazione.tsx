import { Pressable } from 'react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Text } from '@/components/ui/text';
import { Spinner } from '@/components/ui/spinner';
import { PiscinaMappaSelettore, type PiscinaSelezione } from '../PiscinaMappaSelettore';
import type { PostazioneAssegnata } from '../../../services/prenotazioni';
import { formatPostazioni } from '../../../utils/piscinaMappa';

/** Esito del controllo sulle postazioni dell'ultima volta per la data scelta. */
export type VerificaPostazioni = 'in-corso' | 'libere' | 'occupate';
export type ModoPostazioni = 'stesse' | 'mappa';

export const SELEZIONE_VUOTA: PiscinaSelezione = { ombrellone: 0, gazebo: 0, ids: [] };

const TESTI_SINGOLARE = {
  soggetto: 'la tua postazione',
  libera: 'è libera',
  stato: 'libera',
  nonDisponibile: 'non è disponibile',
  stesse: "La stessa postazione dell'ultima volta",
};
const TESTI_PLURALE: typeof TESTI_SINGOLARE = {
  soggetto: 'le tue postazioni',
  libera: 'sono libere',
  stato: 'libere',
  nonDisponibile: 'non sono disponibili',
  stesse: "Le stesse postazioni dell'ultima volta",
};

function Opzione({
  titolo,
  dettaglio,
  selezionata,
  onPress,
}: Readonly<{ titolo: string; dettaglio?: string; selezionata: boolean; onPress: () => void }>) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      // `aria-checked`, non accessibilityState: react-native-web non traduce quest'ultimo.
      aria-checked={selezionata}
      accessibilityLabel={dettaglio ? `${titolo}: ${dettaglio}` : titolo}
      className={`min-h-11 flex-row items-center gap-3 rounded-xl border-2 bg-white px-3 py-2.5 ${
        selezionata ? 'border-emerald-500' : 'border-emerald-200'
      }`}
    >
      <Box
        className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
          selezionata ? 'border-emerald-600' : 'border-emerald-300'
        }`}
      >
        {selezionata ? <Box className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> : null}
      </Box>
      <VStack className="flex-1">
        <Text size="sm" className="font-medium text-emerald-900">
          {titolo}
        </Text>
        {dettaglio ? (
          <Text size="xs" className="font-semibold text-emerald-800">
            {dettaglio}
          </Text>
        ) : null}
      </VStack>
    </Pressable>
  );
}

function riepilogoSelezione(selezione: PiscinaSelezione): string {
  const parti: string[] = [];
  if (selezione.ombrellone > 0) parti.push(`⛱️ ${selezione.ombrellone}`);
  if (selezione.gazebo > 0) parti.push(`⛺ ${selezione.gazebo}`);
  return parti.length > 0 ? parti.join('   ') : 'Nessuna postazione selezionata';
}

function Mappa({
  inventarioId,
  data,
  selezione,
  onSelezione,
}: Readonly<{
  inventarioId: string;
  data: Date;
  selezione: PiscinaSelezione;
  onSelezione: (selezione: PiscinaSelezione) => void;
}>) {
  return (
    <VStack space="xs">
      <PiscinaMappaSelettore
        inventarioId={inventarioId}
        selectedDate={data}
        selectedIds={new Set(selezione.ids)}
        onSelectionChange={onSelezione}
      />
      <Text size="sm" className="text-center font-medium text-emerald-900">
        {riepilogoSelezione(selezione)}
      </Text>
    </VStack>
  );
}

// Scelta delle postazioni in "Riprenota" (piscina): se le postazioni dell'ultima volta sono libere
// nel nuovo giorno il cliente può tenerle (proposte per prime) o sceglierne altre; se non lo sono,
// o se l'ultima volta non erano state assegnate, sceglie sulla mappa tra quelle libere.
export function PostazioniRiprenotazione({
  inventarioId,
  data,
  precedenti,
  verifica,
  modo,
  onModo,
  selezione,
  onSelezione,
}: Readonly<{
  inventarioId: string;
  data: Date | null;
  precedenti: PostazioneAssegnata[];
  verifica: VerificaPostazioni | null;
  modo: ModoPostazioni;
  onModo: (modo: ModoPostazioni) => void;
  selezione: PiscinaSelezione;
  onSelezione: (selezione: PiscinaSelezione) => void;
}>) {
  const etichettaPrecedenti = formatPostazioni(precedenti);
  const testi = precedenti.length === 1 ? TESTI_SINGOLARE : TESTI_PLURALE;
  const mappa = data ? (
    <Mappa inventarioId={inventarioId} data={data} selezione={selezione} onSelezione={onSelezione} />
  ) : null;

  let contenuto: React.ReactNode;
  if (!data) {
    const invito =
      precedenti.length > 0
        ? `Scegli la data: controlleremo se ${testi.soggetto} dell'ultima volta (${etichettaPrecedenti}) ${testi.libera}.`
        : 'Scegli la data per vedere le postazioni libere.';
    contenuto = (
      <Text size="xs" className="text-emerald-900/70">
        {invito}
      </Text>
    );
  } else if (precedenti.length === 0) {
    contenuto = (
      <VStack space="xs">
        <Text size="xs" className="text-emerald-900/70">
          Tocca una postazione libera sulla mappa. Se non ne scegli nessuna, te la assegnerà lo staff
          all'arrivo.
        </Text>
        {mappa}
      </VStack>
    );
  } else if (verifica === 'in-corso' || verifica === null) {
    contenuto = (
      <HStack space="sm" className="items-center py-2">
        <Spinner size="small" />
        <Text size="xs" className="text-emerald-900/70">
          Controllo se {etichettaPrecedenti} {testi.libera}…
        </Text>
      </HStack>
    );
  } else if (verifica === 'libere') {
    contenuto = (
      <VStack space="xs" accessibilityRole="radiogroup">
        <Opzione
          titolo={testi.stesse}
          dettaglio={`${etichettaPrecedenti} · ${testi.stato}`}
          selezionata={modo === 'stesse'}
          onPress={() => onModo('stesse')}
        />
        <Opzione
          titolo="Scegline un'altra dalla mappa"
          selezionata={modo === 'mappa'}
          onPress={() => onModo('mappa')}
        />
        {modo === 'mappa' ? mappa : null}
      </VStack>
    );
  } else {
    contenuto = (
      <VStack space="xs">
        <Box className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2">
          <Text size="xs" className="text-amber-900">
            {etichettaPrecedenti} {testi.nonDisponibile} per questa data. Scegli tra le postazioni
            libere sulla mappa.
          </Text>
        </Box>
        {mappa}
      </VStack>
    );
  }

  return (
    <VStack space="xs">
      <Text size="sm" className="font-medium">
        Postazione
      </Text>
      {contenuto}
    </VStack>
  );
}
