import { useEffect, useMemo, useState } from 'react';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Button, ButtonIcon, ButtonText } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { CalendarDaysIcon, Icon } from '@/components/ui/icon';
import type { EtichetteCalendario } from '../../utils/calendar';
import { toISODate } from '../../utils/piscinaMappa';
import { extractErrorMessage } from '../../utils/errors';
import { Calendario } from './Calendario';
import { FoglioAdattivo } from './FoglioAdattivo';
import { PulsanteAnnulla } from './PulsanteAnnulla';

// Testi del calendario chiusure: il giorno segnato è "chiuso", il tocco lo chiude o lo riapre.
const ETICHETTE_CHIUSURE: EtichetteCalendario = {
  segnato: 'chiuso',
  azioneSegnato: 'tocca per riaprire',
  azioneNormale: 'tocca per chiudere',
};

export type GiornoChiusura = { id: string; data: string };

type GiorniChiusuraCalendarCardProps = {
  titolo: string;
  descrizione: string;
  istruzioni: string;
  ariaLabel: string;
  load: () => Promise<GiornoChiusura[]>;
  create: (isoDate: string) => Promise<GiornoChiusura>;
  remove: (id: string) => Promise<void>;
};

// Calendario a tocco: un giorno normale è aperto, toccarlo lo chiude, toccarlo di nuovo lo
// riapre — nessuna conferma, l'azione è reversibile con un secondo tocco. Proprio per questo il
// calendario vive in un foglio/finestra (FoglioAdattivo) e non inline nella pagina: sempre in
// vista rischierebbe un tocco accidentale durante lo scroll. La card resta un riepilogo più il
// pulsante che lo apre.
export function GiorniChiusuraCalendarCard({
  titolo,
  descrizione,
  istruzioni,
  ariaLabel,
  load,
  create,
  remove,
}: Readonly<GiorniChiusuraCalendarCardProps>) {
  const [chiusure, setChiusure] = useState<GiornoChiusura[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIso, setBusyIso] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    load()
      .then(setChiusure)
      .catch(() => setError('Impossibile caricare i giorni di chiusura.'))
      .finally(() => setIsLoading(false));
    // `load` arriva dal chiamante: dipendere da lei rieseguirebbe il fetch ad ogni render se non
    // fosse memoizzata a monte. Il caricamento serve una volta sola, al mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chiusuraByIso = useMemo(() => {
    const map = new Map<string, GiornoChiusura>();
    chiusure.forEach((giorno) => map.set(giorno.data, giorno));
    return map;
  }, [chiusure]);

  // Giorni chiusi come mappa ISO -> true per il calendario (evidenziati, toccabili per riaprirli).
  const chiuseMap = useMemo(() => Object.fromEntries(chiusure.map((giorno) => [giorno.data, true])), [chiusure]);
  // Fissato al mount: "oggi" non cambia mentre il calendario è aperto.
  const oggi = useMemo(() => new Date(), []);
  const oggiIso = toISODate(oggi);

  const handleToggleGiorno = async (iso: string) => {
    setError(null);
    setBusyIso(iso);
    try {
      const esistente = chiusuraByIso.get(iso);
      if (esistente) {
        await remove(esistente.id);
        setChiusure((prev) => prev.filter((giorno) => giorno.id !== esistente.id));
      } else {
        const created = await create(iso);
        setChiusure((prev) => [...prev, created]);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossibile aggiornare il giorno.'));
    } finally {
      setBusyIso(null);
    }
  };

  const prossime = chiusure.filter((giorno) => giorno.data >= oggiIso).length;

  return (
    <VStack space="sm" className="w-full rounded-2xl border border-sky-200 bg-white p-4">
      <HStack space="xs" className="items-center">
        <Icon as={CalendarDaysIcon} size="sm" className="text-sky-700" />
        <Heading size="sm">{titolo}</Heading>
      </HStack>
      <Text size="xs" className="text-muted-foreground">
        {descrizione}
      </Text>

      {isLoading ? (
        <HStack className="items-center py-2">
          <Spinner size="small" />
        </HStack>
      ) : (
        <>
          <Text size="xs" className="text-sky-900/70">
            {prossime > 0
              ? `${prossime} giorno/i di chiusura da oggi in poi.`
              : 'Nessun giorno di chiusura programmato.'}
          </Text>

          {error ? (
            <Text size="xs" className="text-destructive">
              {error}
            </Text>
          ) : null}

          <Button
            size="sm"
            variant="outline"
            className="min-h-11 self-start border-2 border-sky-300 bg-white"
            onPress={() => setIsOpen(true)}
          >
            <ButtonIcon as={CalendarDaysIcon} className="text-sky-700" />
            <ButtonText className="text-sky-700">Apri calendario</ButtonText>
          </Button>
        </>
      )}

      <FoglioAdattivo
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        titolo={titolo}
        sottotitolo={istruzioni}
        accessibilityLabel={ariaLabel}
        larghezza={760}
      >
        <Calendario
          onSelect={(date) => void handleToggleGiorno(toISODate(date))}
          minDate={oggi}
          markedDates={chiuseMap}
          busyDate={busyIso}
          etichette={ETICHETTE_CHIUSURE}
        />

        {error ? (
          <Text size="xs" className="text-destructive">
            {error}
          </Text>
        ) : null}

        <PulsanteAnnulla label="Chiudi" onPress={() => setIsOpen(false)} />
      </FoglioAdattivo>
    </VStack>
  );
}
