import { lazy, Suspense, useEffect, useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { VStack } from '@/components/ui/vstack';
import { Text } from '@/components/ui/text';
import { HStack } from '@/components/ui/hstack';
import { ClockIcon, Icon } from '@/components/ui/icon';
// Stesso orologio della prenotazione piscina (app/cliente/piscina/[inventarioId].tsx), caricato
// dinamicamente per non farlo entrare nel bundle valutato su ogni pagina.
const TimePickerModal = lazy(() =>
  import('react-native-paper-dates').then((m) => ({ default: m.TimePickerModal }))
);
import { ClienteFooter } from '../../../../src/components/cliente/ClienteFooter';
import { ConfermaPrenotazionePiscina } from '../../../../src/components/cliente/ConfermaPrenotazionePiscina';
import {
  DETTAGLIO_SCROLL_CONTENT,
  DettaglioErrore,
  DettaglioHeader,
  DettaglioLoading,
  DownloadPdfButton,
  InfoRow,
  RiepilogoCard,
  RiprenotaButton,
  RiprenotaPanel,
  SezioneDettaglio,
} from '../../../../src/components/cliente/storico/DettaglioStoricoUI';
import {
  PostazioniRiprenotazione,
  SELEZIONE_VUOTA,
  type ModoPostazioni,
  type VerificaPostazioni,
} from '../../../../src/components/cliente/storico/PostazioniRiprenotazione';
import type { PiscinaSelezione } from '../../../../src/components/cliente/PiscinaMappaSelettore';
import { useScaricaPdf } from '../../../../src/hooks/useScaricaPdf';
import { nomeFileDocumento } from '../../../../src/utils/biglietto';
import {
  createPrenotazionePiscina,
  getBigliettoUrl,
  getDettaglioPubblicoPiscina,
  getDisponibilitaPiscina,
  getGiorniPieniMese,
  getPostazioniOccupate,
  type DettaglioPiscinaPubblico,
} from '../../../../src/services/prenotazioni';
import { getPiscinaInventario, listPostazioni, type PiscinaInventario } from '../../../../src/services/struttura';
import { assegnaPostazioni } from '../../../../src/utils/assegnazionePostazioni';
import { dateToMap } from '../../../../src/utils/calendar';
import { extractErrorMessage } from '../../../../src/utils/errors';
import {
  formatDateDDMMYYYY,
  formatDisplayDate,
  formatPostazioni,
  formatTime,
  minutesToHHMM,
  parseHHMMToMinutes,
  postazioniAncoraLibere,
  toISODate,
  validateOrarioIngressoIntero,
  validateOrarioIngressoRidotto,
  validateOrarioPiscina,
} from '../../../../src/utils/piscinaMappa';

// Pagina di dettaglio raggiunta da una card di app/cliente/storico/index.tsx: carica il singolo
// record per id (l'UUID funge da segreto, stesso principio del biglietto PDF).

const RISORSE_ROWS: Array<{
  key: 'ingressi' | 'ingressi_ridotti' | 'ingressi_bambini' | 'ingressi_gratuiti' | 'ombrellone' | 'gazebo' | 'lettino' | 'sdraia';
  icon: string;
  label: string;
}> = [
  { key: 'ingressi', icon: '🎟️', label: 'Ingressi interi' },
  { key: 'ingressi_ridotti', icon: '🌇', label: 'Ingressi ridotti' },
  { key: 'ingressi_bambini', icon: '🧒', label: 'Ingressi bambini' },
  { key: 'ingressi_gratuiti', icon: '🆓', label: 'Ingressi gratuiti' },
  { key: 'ombrellone', icon: '⛱️', label: 'Ombrelloni' },
  { key: 'gazebo', icon: '⛺', label: 'Gazebi' },
  { key: 'lettino', icon: '🛏️', label: 'Lettini' },
  { key: 'sdraia', icon: '🪑', label: 'Sdraie' },
];

const header = <DettaglioHeader titolo="Dettaglio prenotazione" sottotitolo="Piscina" />;

// Stesse regole del form di prenotazione originale, applicate ai contatori ingressi della
// prenotazione copiata (non modificabili qui).
function erroreOrarioRiprenotazione(
  orario: string,
  prenotazione: DettaglioPiscinaPubblico,
  inventario: PiscinaInventario | null,
  data: Date
): string | null {
  // Fallback minimo se l'inventario non è ancora caricato: il backend rivalida comunque tutto.
  if (!inventario) return parseHHMMToMinutes(orario) === null ? 'Inserisci un orario valido (HH:MM).' : null;
  const soglia = inventario.orario_inizio_ridotto;
  return (
    validateOrarioPiscina(orario, inventario, data) ??
    validateOrarioIngressoRidotto(orario, prenotazione.ingressi_ridotti, soglia) ??
    (Number.parseFloat(inventario.prezzo_ingresso_ridotto) > 0
      ? validateOrarioIngressoIntero(orario, prenotazione.ingressi, soglia)
      : null)
  );
}

// Le postazioni dell'ultima volta esistono ancora e sono tutte libere nel giorno scelto?
async function stessePostazioniLibere(prenotazione: DettaglioPiscinaPubblico, dataISO: string): Promise<boolean> {
  const [delGiorno, occupate] = await Promise.all([
    listPostazioni(prenotazione.inventario, dataISO),
    getPostazioniOccupate({ inventario: prenotazione.inventario, data: dataISO }),
  ]);
  return postazioniAncoraLibere(
    prenotazione.postazioni.map((p) => p.id),
    delGiorno,
    occupate
  );
}

// Quali postazioni assegnare e quanti ombrelloni/gazebi registrare; `errore` se il cliente deve
// ancora scegliere sulla mappa.
function postazioniDaPrenotare(
  prenotazione: DettaglioPiscinaPubblico,
  usaLeStesse: boolean,
  selezione: PiscinaSelezione
): { ids: string[]; ombrellone: number; gazebo: number } | { errore: string } {
  if (usaLeStesse) {
    return {
      ids: prenotazione.postazioni.map((p) => p.id),
      ombrellone: prenotazione.ombrellone,
      gazebo: prenotazione.gazebo,
    };
  }
  if (selezione.ids.length > 0) return selezione;
  // Mai assegnate l'ultima volta: senza una scelta restano "Da assegnare" per lo staff, come prima.
  if (prenotazione.postazioni.length === 0) {
    return { ids: [], ombrellone: prenotazione.ombrellone, gazebo: prenotazione.gazebo };
  }
  return { errore: 'Scegli almeno una postazione libera sulla mappa.' };
}

export default function DettaglioPrenotazionePiscinaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [prenotazione, setPrenotazione] = useState<DettaglioPiscinaPubblico | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const download = useScaricaPdf('Impossibile scaricare il biglietto. Riprova.');

  // Inventario della prenotazione originale, caricato dopo il dettaglio solo per validare la
  // riprenotazione: un suo fallimento non fa fallire la pagina.
  const [inventario, setInventario] = useState<PiscinaInventario | null>(null);

  // Riprenotazione: stessi ingressi, lettini e sdraie della prenotazione originale; il cliente
  // sceglie data e orario. Le postazioni dell'ultima volta si riassegnano se libere nel nuovo
  // giorno, altrimenti si scelgono sulla mappa (PostazioniRiprenotazione).
  const [isRiprenotando, setIsRiprenotando] = useState(false);
  const [dataRiprenotazione, setDataRiprenotazione] = useState<Date | null>(null);
  const [oraRiprenotazione, setOraRiprenotazione] = useState('');
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [fullByDate, setFullByDate] = useState<Record<string, boolean>>({});
  const [riprenotazioneError, setRiprenotazioneError] = useState<string | null>(null);
  const [isSubmittingRiprenotazione, setIsSubmittingRiprenotazione] = useState(false);
  const [riepilogoRiprenotazione, setRiepilogoRiprenotazione] = useState<{
    nomeInventario: string;
    dataLabel: string;
    /** "YYYY-MM-DD" dal server: serve al nome del file del biglietto. */
    data: string;
    orario: string;
    prenotazioneId: string;
  } | null>(null);
  const downloadRiprenotazione = useScaricaPdf('Impossibile scaricare il biglietto. Riprova.');
  const [verificaPostazioni, setVerificaPostazioni] = useState<VerificaPostazioni | null>(null);
  const [modoPostazioni, setModoPostazioni] = useState<ModoPostazioni>('stesse');
  const [selezioneMappa, setSelezioneMappa] = useState<PiscinaSelezione>(SELEZIONE_VUOTA);

  useEffect(() => {
    if (!id) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    getDettaglioPubblicoPiscina(id)
      .then((data) => {
        if (cancelled) return;
        setPrenotazione(data);
        setIsLoading(false);
        getPiscinaInventario(data.inventario)
          .then((inv) => {
            if (!cancelled) setInventario(inv);
          })
          .catch(() => {});
      })
      .catch(() => {
        if (!cancelled) {
          setError('Prenotazione non trovata.');
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Ad ogni data scelta si ricontrolla se le postazioni dell'ultima volta sono libere: se sì sono
  // proposte per prime, se no (o se il controllo non riesce) si passa alla mappa.
  useEffect(() => {
    if (!prenotazione || !dataRiprenotazione || prenotazione.postazioni.length === 0) {
      setVerificaPostazioni(null);
      return;
    }
    let annullato = false;
    setVerificaPostazioni('in-corso');
    void stessePostazioniLibere(prenotazione, toISODate(dataRiprenotazione))
      .catch(() => false)
      .then((libere) => {
        if (annullato) return;
        setVerificaPostazioni(libere ? 'libere' : 'occupate');
        setModoPostazioni(libere ? 'stesse' : 'mappa');
      });
    return () => {
      annullato = true;
    };
  }, [prenotazione, dataRiprenotazione]);

  const handleVisibleMonthChange = (anno: number, mese: number) => {
    if (!prenotazione) return;
    getGiorniPieniMese({ inventario: prenotazione.inventario, anno, mese })
      .then((date) => setFullByDate((prev) => ({ ...prev, ...dateToMap(date) })))
      .catch(() => {});
  };

  const handleSubmitRiprenotazione = async () => {
    if (!prenotazione) return;
    if (!dataRiprenotazione) {
      setRiprenotazioneError('Scegli la data della nuova prenotazione.');
      return;
    }
    const orario = oraRiprenotazione.trim();
    const erroreOrario = erroreOrarioRiprenotazione(orario, prenotazione, inventario, dataRiprenotazione);
    if (erroreOrario) {
      setRiprenotazioneError(erroreOrario);
      return;
    }

    if (verificaPostazioni === 'in-corso') {
      setRiprenotazioneError('Attendi il controllo della postazione.');
      return;
    }
    const usaLeStesse = verificaPostazioni === 'libere' && modoPostazioni === 'stesse';
    const postazioni = postazioniDaPrenotare(prenotazione, usaLeStesse, selezioneMappa);
    if ('errore' in postazioni) {
      setRiprenotazioneError(postazioni.errore);
      return;
    }

    setRiprenotazioneError(null);
    setIsSubmittingRiprenotazione(true);
    try {
      const dataISO = toISODate(dataRiprenotazione);
      const disponibilita = await getDisponibilitaPiscina({ inventario: prenotazione.inventario, data: dataISO });
      if (disponibilita.pieno) {
        setRiprenotazioneError('Il giorno scelto è già al completo: scegline un altro.');
        return;
      }
      // Ricontrollo subito prima di prenotare: tra la scelta della data e la conferma qualcun
      // altro potrebbe averle prese.
      if (usaLeStesse && !(await stessePostazioniLibere(prenotazione, dataISO))) {
        setVerificaPostazioni('occupate');
        setModoPostazioni('mappa');
        setRiprenotazioneError('Nel frattempo la postazione è stata prenotata: scegline una libera sulla mappa.');
        return;
      }
      const nuova = await createPrenotazionePiscina({
        cliente_id: prenotazione.cliente_id,
        data: dataISO,
        ora: orario,
        stato: 'CONFIRMED',
        inventario: prenotazione.inventario,
        ingressi: prenotazione.ingressi,
        ingressi_ridotti: prenotazione.ingressi_ridotti,
        ingressi_bambini: prenotazione.ingressi_bambini,
        ingressi_gratuiti: prenotazione.ingressi_gratuiti,
        ombrellone: postazioni.ombrellone,
        gazebo: postazioni.gazebo,
        lettino: prenotazione.lettino,
        sdraia: prenotazione.sdraia,
        note: prenotazione.note,
      });
      // Prima della conferma: così l'anteprima del biglietto mostra già i numeri delle postazioni.
      await assegnaPostazioni({
        postazioniIds: postazioni.ids,
        prenotazioneId: nuova.id,
        data: dataISO,
        orario,
        clienteNome: prenotazione.cliente_nome,
        lettini: prenotazione.lettino,
        sdraie: prenotazione.sdraia,
      });
      setRiepilogoRiprenotazione({
        nomeInventario: prenotazione.inventario_nome,
        dataLabel: formatDisplayDate(dataRiprenotazione),
        data: nuova.data,
        orario,
        prenotazioneId: nuova.id,
      });
    } catch (err) {
      setRiprenotazioneError(extractErrorMessage(err, 'Impossibile completare la riprenotazione. Riprova.'));
    } finally {
      setIsSubmittingRiprenotazione(false);
    }
  };

  if (isLoading) return <DettaglioLoading />;

  if (error || !prenotazione) {
    return <DettaglioErrore header={header} messaggio={error ?? 'Prenotazione non trovata.'} />;
  }

  if (riepilogoRiprenotazione) {
    const nuovaId = riepilogoRiprenotazione.prenotazioneId;
    return (
      <ConfermaPrenotazionePiscina
        nomeInventario={riepilogoRiprenotazione.nomeInventario}
        dataLabel={riepilogoRiprenotazione.dataLabel}
        orario={riepilogoRiprenotazione.orario}
        prenotazioneId={nuovaId}
        isDownloading={downloadRiprenotazione.isDownloading}
        onScaricaBiglietto={() => downloadRiprenotazione.scarica(getBigliettoUrl(nuovaId), nomeFileDocumento('biglietto-piscina', riepilogoRiprenotazione.data, riepilogoRiprenotazione.orario))}
        onTornaHome={() => router.replace('/cliente')}
        downloadError={downloadRiprenotazione.error}
      />
    );
  }

  const minutiOrologio = parseHHMMToMinutes(oraRiprenotazione) ?? parseHHMMToMinutes(formatTime(prenotazione.ora)) ?? 0;
  const risorse = RISORSE_ROWS.filter((row) => prenotazione[row.key] > 0);
  const haPostazioni = prenotazione.ombrellone + prenotazione.gazebo > 0;
  const descrizioneRiprenota = haPostazioni
    ? "Verrà creata una nuova prenotazione con gli stessi ingressi, lettini e sdraie di questa. Scegli data e orario: se la postazione dell'ultima volta è libera puoi tenerla, altrimenti ne scegli un'altra dalla mappa."
    : "Verrà creata una nuova prenotazione con le stesse risorse di questa (ingressi, lettini/sdraie). Scegli solo la data e l'orario.";

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName={DETTAGLIO_SCROLL_CONTENT}>
      <VStack space="lg" className="w-full grow">
        {header}

        <RiepilogoCard
          titolo={prenotazione.inventario_nome}
          quando={`${formatDateDDMMYYYY(prenotazione.data)} · ${formatTime(prenotazione.ora)}`}
          stato={prenotazione.stato}
          clienteNome={prenotazione.cliente_nome}
          clienteTelefono={prenotazione.cliente_telefono}
          note={prenotazione.note}
        >
          {risorse.length > 0 ? (
            <SezioneDettaglio titolo="Risorse prenotate">
              {risorse.map((row) => (
                <InfoRow key={row.key} icon={row.icon} label={row.label} value={prenotazione[row.key]} />
              ))}
              {prenotazione.postazioni.length > 0 ? (
                <InfoRow icon="📍" label="Postazioni" value={formatPostazioni(prenotazione.postazioni)} />
              ) : null}
            </SezioneDettaglio>
          ) : null}
        </RiepilogoCard>

        {prenotazione.stato === 'CANCELLED' ? null : (
          <DownloadPdfButton
            etichetta="Scarica biglietto (PDF)"
            isDownloading={download.isDownloading}
            onPress={() => download.scarica(getBigliettoUrl(prenotazione.id), nomeFileDocumento('biglietto-piscina', prenotazione.data, prenotazione.ora))}
          />
        )}

        {isRiprenotando ? (
          <RiprenotaPanel
            cosa="prenotazione"
            descrizione={descrizioneRiprenota}
            data={dataRiprenotazione}
            onSelectData={setDataRiprenotazione}
            fullDates={fullByDate}
            calendarCaption="I giorni evidenziati in rosa sono già al completo."
            onVisibleMonthChange={handleVisibleMonthChange}
            error={riprenotazioneError}
            isSubmitting={isSubmittingRiprenotazione}
            onSubmit={handleSubmitRiprenotazione}
            onAnnulla={() => setIsRiprenotando(false)}
          >
            <VStack space="xs">
              <Text size="sm" className="font-medium">
                Orario
              </Text>
              <Pressable
                onPress={() => setIsTimePickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Scegli l'orario di arrivo dall'orologio"
                className="rounded-xl border-2 border-emerald-300 bg-white px-3 py-2.5"
              >
                <HStack space="xs" className="items-center">
                  <Icon as={ClockIcon} size="sm" className="text-emerald-700" />
                  <Text size="sm" className={oraRiprenotazione ? 'font-medium text-emerald-900' : 'text-muted-foreground'}>
                    {oraRiprenotazione || "Scegli l'orario"}
                  </Text>
                </HStack>
              </Pressable>
              <Suspense fallback={null}>
                <TimePickerModal
                  visible={isTimePickerOpen}
                  onDismiss={() => setIsTimePickerOpen(false)}
                  onConfirm={({ hours, minutes }) => {
                    setIsTimePickerOpen(false);
                    setOraRiprenotazione(minutesToHHMM(hours * 60 + minutes));
                  }}
                  // L'orologio parte dall'orario scelto o, la prima volta, da quello della
                  // prenotazione originale.
                  hours={Math.floor(minutiOrologio / 60)}
                  minutes={minutiOrologio % 60}
                  use24HourClock
                  locale="it"
                  label="Orario di arrivo previsto"
                  cancelLabel="Annulla"
                  confirmLabel="OK"
                  animationType="fade"
                />
              </Suspense>
              {inventario ? (
                <Text size="2xs" className="text-emerald-900/70">
                  La piscina è aperta dalle {inventario.orario_apertura.slice(0, 5)} alle{' '}
                  {inventario.orario_chiusura.slice(0, 5)}.
                </Text>
              ) : null}
            </VStack>
            {haPostazioni ? (
              <PostazioniRiprenotazione
                inventarioId={prenotazione.inventario}
                data={dataRiprenotazione}
                precedenti={prenotazione.postazioni}
                verifica={verificaPostazioni}
                modo={modoPostazioni}
                onModo={setModoPostazioni}
                selezione={selezioneMappa}
                onSelezione={setSelezioneMappa}
              />
            ) : null}
          </RiprenotaPanel>
        ) : (
          <RiprenotaButton etichetta="Riprenota questa prenotazione" onPress={() => setIsRiprenotando(true)} />
        )}

        <ClienteFooter />
      </VStack>
    </ScrollView>
  );
}
