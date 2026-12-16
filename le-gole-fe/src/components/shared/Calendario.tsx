import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Text } from '@/components/ui/text';
import { Spinner } from '@/components/ui/spinner';
import { ChevronLeftIcon, ChevronRightIcon, Icon } from '@/components/ui/icon';
import { toISODate } from '../../utils/piscinaMappa';
import {
  addMonths,
  addWeeks,
  buildMonthGrid,
  buildWeekGrid,
  etichettaAccessibilitaCella,
  fasciaConteggio,
  formatMonthLabel,
  formatWeekLabel,
  mesiDelPeriodo,
  righeSettimane,
  soloGiorno,
  startOfMonth,
  startOfWeek,
  statoCella,
  WEEKDAY_LABELS,
  type CalendarDay,
  type EtichetteCalendario,
  type FasciaConteggio,
  type StatoCella,
  type VistaCalendario,
} from '../../utils/calendar';

// Stessa soglia di FoglioAdattivo (`md:`): da qui il calendario passa ai riquadri grandi, nella
// finestra centrata; sotto resta la griglia compatta a cerchi del foglio dal basso.
const LARGHEZZA_GRANDE = 768;

// Colori letterali (invariante 6): lo stato di un giorno è l'informazione principale del
// calendario e non deve dipendere dalla risoluzione delle classi NativeWind su nativo.
type Tono = { sfondo: string; sfondoCompatto: string; bordo: string; testo: string };
const TONI: Record<StatoCella, Tono> = {
  selezionato: { sfondo: '#0284c7', sfondoCompatto: '#0284c7', bordo: '#0284c7', testo: '#ffffff' },
  pieno: { sfondo: '#fff1f2', sfondoCompatto: '#ffe4e6', bordo: '#fecdd3', testo: '#e11d48' },
  segnato: { sfondo: '#ffe4e6', sfondoCompatto: '#ffe4e6', bordo: '#fda4af', testo: '#be123c' },
  fuoriMese: {
    sfondo: 'transparent',
    sfondoCompatto: 'transparent',
    bordo: 'transparent',
    testo: 'rgba(12, 74, 110, 0.2)',
  },
  disabilitato: {
    sfondo: '#f8fafc',
    sfondoCompatto: 'transparent',
    bordo: '#f1f5f9',
    testo: 'rgba(12, 74, 110, 0.3)',
  },
  normale: { sfondo: '#ffffff', sfondoCompatto: 'transparent', bordo: '#e0f2fe', testo: '#0c4a6e' },
};
const BORDO_OGGI = '#38bdf8'; // sky-400
const TESTO_TITOLO = '#0c4a6e'; // sky-900
const TESTO_SECONDARIO = 'rgba(12, 74, 110, 0.55)';
const BORDO_PULSANTE = '#7dd3fc'; // sky-300
const CONTEGGIO: Record<FasciaConteggio, { sfondo: string; testo: string }> = {
  basso: { sfondo: '#d1fae5', testo: '#047857' },
  medio: { sfondo: '#fef3c7', testo: '#b45309' },
  alto: { sfondo: '#ffe4e6', testo: '#be123c' },
};

const ETICHETTE_FRECCE: Record<VistaCalendario, [string, string]> = {
  month: ['Mese precedente', 'Mese successivo'],
  week: ['Settimana precedente', 'Settimana successiva'],
};

// Altezze fisse dei riquadri grandi: in vista settimana c'è spazio per il conteggio esteso.
const ALTEZZA_RIQUADRO: Record<VistaCalendario, number> = { month: 68, week: 104 };

export type CalendarioProps = {
  /** Giorno selezionato; null/omesso per i calendari "a tocco" senza selezione (chiusure). */
  selectedDate?: Date | null;
  onSelect: (date: Date) => void;
  /** Giorni prima/dopo sono disabilitati. Omessi = nessun limite. */
  minDate?: Date;
  maxDate?: Date;
  /** ISODate -> numero di prenotazioni (solo staff). Abilita anche la vista Settimana. */
  countsByDate?: Record<string, number>;
  /** ISODate "tutto prenotato"/chiusi al canale: non selezionabili (Area Cliente). */
  fullDates?: Record<string, boolean>;
  /** ISODate evidenziati ma selezionabili (giorni di chiusura, da riaprire con un tocco). */
  markedDates?: Record<string, boolean>;
  /** ISODate con un salvataggio in corso: mostra uno spinner e non è toccabile. */
  busyDate?: string | null;
  etichette?: EtichetteCalendario;
  onVisibleMonthChange?: (anno: number, mese: number) => void;
};

type ContestoCella = {
  selectedDate: Date | null;
  today: Date;
  minDay: Date | null;
  maxDay: Date | null;
  countsByDate?: Record<string, number>;
  fullDates?: Record<string, boolean>;
  markedDates?: Record<string, boolean>;
  busyDate: string | null;
  etichette: EtichetteCalendario;
  vista: VistaCalendario;
  grande: boolean;
  onSelect: (date: Date) => void;
};

/**
 * Calendario condiviso da tutti i selettori di data (cliente e staff) e dai giorni di chiusura.
 * Telefono: griglia compatta a cerchi. Da `md:`: riquadri grandi con numero, "Oggi", conteggio o
 * stato del giorno, barra con "Oggi" e legenda dei colori. Lo stato di ogni cella è calcolato da
 * funzioni pure in `utils/calendar.ts` (testate); qui c'è solo la resa.
 */
export function Calendario({
  selectedDate = null,
  onSelect,
  minDate,
  maxDate,
  countsByDate,
  fullDates,
  markedDates,
  busyDate = null,
  etichette = {},
  onVisibleMonthChange,
}: Readonly<CalendarioProps>) {
  const { width } = useWindowDimensions();
  const grande = width >= LARGHEZZA_GRANDE;
  const supportaSettimana = countsByDate !== undefined;
  const today = new Date();
  const base = selectedDate ?? today;

  const [vista, setVista] = useState<VistaCalendario>('month');
  const [meseVisibile, setMeseVisibile] = useState(() => startOfMonth(base));
  const [inizioSettimana, setInizioSettimana] = useState(() => startOfWeek(base));

  useEffect(() => {
    if (!onVisibleMonthChange) return;
    mesiDelPeriodo(vista, meseVisibile, inizioSettimana).forEach(({ anno, mese }) => onVisibleMonthChange(anno, mese));
    // Solo al cambio di vista/periodo, non ad ogni render del chiamante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista, meseVisibile, inizioSettimana]);

  const cambiaVista = (nuova: VistaCalendario) => {
    setMeseVisibile(startOfMonth(base));
    setInizioSettimana(startOfWeek(base));
    setVista(nuova);
  };

  const sposta = (delta: number) => {
    if (vista === 'month') setMeseVisibile((m) => addMonths(m, delta));
    else setInizioSettimana((w) => addWeeks(w, delta));
  };

  const vaiAOggi = () => {
    setMeseVisibile(startOfMonth(today));
    setInizioSettimana(startOfWeek(today));
  };

  const celle = vista === 'month' ? buildMonthGrid(meseVisibile) : buildWeekGrid(inizioSettimana);
  const titolo = vista === 'month' ? formatMonthLabel(meseVisibile) : formatWeekLabel(inizioSettimana);
  const contesto: ContestoCella = {
    selectedDate,
    today,
    minDay: soloGiorno(minDate),
    maxDay: soloGiorno(maxDate),
    countsByDate,
    fullDates,
    markedDates,
    busyDate,
    etichette,
    vista,
    grande,
    onSelect,
  };

  return (
    <VStack space={grande ? 'md' : 'sm'} className="w-full">
      {supportaSettimana ? <SelettoreVista vista={vista} onChange={cambiaVista} grande={grande} /> : null}
      <BarraNavigazione titolo={titolo} vista={vista} grande={grande} onSposta={sposta} onOggi={vaiAOggi} />
      <IntestazioneGiorni grande={grande} />
      <VStack space="xs" className="w-full">
        {righeSettimane(celle).map((settimana) => (
          <HStack key={toISODate(settimana[0].date)} className="w-full">
            {settimana.map((giorno) => (
              <Cella key={toISODate(giorno.date)} giorno={giorno} contesto={contesto} />
            ))}
          </HStack>
        ))}
      </VStack>
      {grande ? (
        <Legenda
          conSelezione={selectedDate !== null}
          conPieni={fullDates !== undefined}
          conSegnati={markedDates !== undefined}
          conConteggi={supportaSettimana}
          etichette={etichette}
        />
      ) : null}
    </VStack>
  );
}

function SelettoreVista({
  vista,
  onChange,
  grande,
}: Readonly<{ vista: VistaCalendario; onChange: (v: VistaCalendario) => void; grande: boolean }>) {
  const opzioni: Array<{ valore: VistaCalendario; label: string; a11y: string }> = [
    { valore: 'month', label: 'Mese', a11y: 'Vista mensile' },
    { valore: 'week', label: 'Settimana', a11y: 'Vista settimanale' },
  ];
  return (
    <HStack space="xs" className={`rounded-full bg-sky-50 p-1 ${grande ? 'self-start' : 'w-full'}`}>
      {opzioni.map((opzione) => {
        const attiva = vista === opzione.valore;
        return (
          <Pressable
            key={opzione.valore}
            accessibilityRole="button"
            accessibilityLabel={opzione.a11y}
            accessibilityState={{ selected: attiva }}
            onPress={() => onChange(opzione.valore)}
            className={`min-h-9 items-center justify-center rounded-full px-5 ${grande ? '' : 'flex-1'}`}
            style={{ backgroundColor: attiva ? '#0284c7' : 'transparent' }}
          >
            <Text size="xs" className="font-bold" style={{ color: attiva ? '#ffffff' : '#0369a1' }}>
              {opzione.label}
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}

function PulsanteFreccia({
  direzione,
  vista,
  onPress,
}: Readonly<{ direzione: -1 | 1; vista: VistaCalendario; onPress: () => void }>) {
  const [precedente, successivo] = ETICHETTE_FRECCE[vista];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direzione < 0 ? precedente : successivo}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full active:opacity-70"
      style={{ borderWidth: 2, borderColor: BORDO_PULSANTE, backgroundColor: '#ffffff' }}
    >
      <Icon as={direzione < 0 ? ChevronLeftIcon : ChevronRightIcon} size="sm" color={TESTO_TITOLO} />
    </Pressable>
  );
}

function BarraNavigazione({
  titolo,
  vista,
  grande,
  onSposta,
  onOggi,
}: Readonly<{
  titolo: string;
  vista: VistaCalendario;
  grande: boolean;
  onSposta: (delta: number) => void;
  onOggi: () => void;
}>) {
  const testoTitolo = (
    <Text size="2xs" className="font-bold capitalize" style={{ color: TESTO_TITOLO, fontSize: grande ? 22 : 16 }}>
      {titolo}
    </Text>
  );

  if (!grande) {
    return (
      <HStack className="items-center justify-between">
        <PulsanteFreccia direzione={-1} vista={vista} onPress={() => onSposta(-1)} />
        {testoTitolo}
        <PulsanteFreccia direzione={1} vista={vista} onPress={() => onSposta(1)} />
      </HStack>
    );
  }

  // Da tablet in su: titolo a sinistra, comandi raggruppati a destra (schema dei calendari desktop).
  return (
    <HStack className="items-center justify-between">
      {testoTitolo}
      <HStack space="sm" className="items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Vai al periodo di oggi"
          onPress={onOggi}
          className="min-h-11 items-center justify-center rounded-full px-4 active:opacity-70"
          style={{ borderWidth: 2, borderColor: BORDO_PULSANTE, backgroundColor: '#ffffff' }}
        >
          <Text size="sm" className="font-semibold" style={{ color: TESTO_TITOLO }}>
            Oggi
          </Text>
        </Pressable>
        <PulsanteFreccia direzione={-1} vista={vista} onPress={() => onSposta(-1)} />
        <PulsanteFreccia direzione={1} vista={vista} onPress={() => onSposta(1)} />
      </HStack>
    </HStack>
  );
}

function IntestazioneGiorni({ grande }: Readonly<{ grande: boolean }>) {
  return (
    <HStack className="w-full">
      {WEEKDAY_LABELS.map((label) => (
        <View key={label} style={{ flex: 1, alignItems: grande ? 'flex-start' : 'center', paddingHorizontal: 8 }}>
          <Text
            size="2xs"
            className="font-semibold uppercase"
            style={{ color: TESTO_SECONDARIO, fontSize: grande ? 12 : 10, letterSpacing: 0.5 }}
          >
            {label}
          </Text>
        </View>
      ))}
    </HStack>
  );
}

function Cella({ giorno, contesto }: Readonly<{ giorno: CalendarDay; contesto: ContestoCella }>) {
  const iso = toISODate(giorno.date);
  const count = contesto.countsByDate?.[iso] ?? 0;
  const isBusy = contesto.busyDate === iso;
  const { stato, disabilitato, oggi } = statoCella({
    date: giorno.date,
    inCurrentMonth: giorno.inCurrentMonth,
    selectedDate: contesto.selectedDate,
    today: contesto.today,
    minDay: contesto.minDay,
    maxDay: contesto.maxDay,
    isFull: contesto.fullDates?.[iso] ?? false,
    isMarked: contesto.markedDates?.[iso] ?? false,
    isBusy,
  });
  // I giorni fuori mese non mostrano conteggi: appartengono a un altro periodo.
  const conteggioVisibile = giorno.inCurrentMonth ? count : 0;

  return (
    <Pressable
      disabled={disabilitato}
      onPress={() => contesto.onSelect(giorno.date)}
      accessibilityRole="button"
      accessibilityLabel={etichettaAccessibilitaCella(iso, stato, conteggioVisibile, contesto.etichette)}
      accessibilityState={{ disabled: disabilitato, selected: stato === 'selezionato', busy: isBusy }}
      style={({ pressed }) => ({ flex: 1, padding: contesto.grande ? 3 : 0, opacity: pressed ? 0.7 : 1 })}
    >
      {contesto.grande ? (
        <RiquadroGrande
          giorno={giorno}
          stato={stato}
          oggi={oggi}
          count={conteggioVisibile}
          isBusy={isBusy}
          vista={contesto.vista}
          etichette={contesto.etichette}
        />
      ) : (
        <CerchioCompatto
          giorno={giorno}
          stato={stato}
          oggi={oggi}
          count={conteggioVisibile}
          isBusy={isBusy}
          vista={contesto.vista}
        />
      )}
    </Pressable>
  );
}

type PropsResaCella = {
  giorno: CalendarDay;
  stato: StatoCella;
  oggi: boolean;
  count: number;
  isBusy: boolean;
  vista: VistaCalendario;
};

function NumeroGiorno({ giorno, stato, size }: Readonly<{ giorno: CalendarDay; stato: StatoCella; size: number }>) {
  return (
    <Text
      size="2xs"
      maxFontSizeMultiplier={1.3}
      style={{
        fontSize: size,
        color: TONI[stato].testo,
        fontWeight: stato === 'selezionato' ? '700' : '600',
        textDecorationLine: stato === 'pieno' ? 'line-through' : 'none',
      }}
    >
      {giorno.date.getDate()}
    </Text>
  );
}

// Telefono: cerchio con il numero, anello per "oggi", goccia col conteggio in alto a destra.
function CerchioCompatto({ giorno, stato, oggi, count, isBusy, vista }: Readonly<PropsResaCella>) {
  const diametro = vista === 'week' ? 44 : 36;
  const conAnelloOggi = oggi && stato !== 'selezionato' && stato !== 'pieno';
  // La goccia è sorella del cerchio, non figlia: su Android una View con `borderRadius` ritaglia i
  // figli che escono dai suoi bordi (stessa trappola del badge in NotificationsBell). Il
  // contenitore esterno non è arrotondato, quindi non taglia nulla.
  return (
    <View style={{ alignItems: 'center', paddingVertical: 4 }}>
      <View style={{ width: diametro, height: diametro }}>
        <View
          style={{
            width: diametro,
            height: diametro,
            borderRadius: diametro / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: TONI[stato].sfondoCompatto,
            borderWidth: conAnelloOggi ? 2 : 0,
            borderColor: BORDO_OGGI,
          }}
        >
          {isBusy ? <Spinner size="small" /> : <NumeroGiorno giorno={giorno} stato={stato} size={14} />}
        </View>
        {count > 0 ? <GocciaConteggio count={count} grande={vista === 'week'} /> : null}
      </View>
    </View>
  );
}

// Badge staccato dal cerchio con un anello del colore di fondo (effetto "ritagliato"). Font e
// dimensioni inline: le classi `text-2xs` non esistono nel progetto e su nativo `lineHeight` da
// classe moltiplicherebbe il font della classe, non questo (stessa trappola di NotificationsBell).
function GocciaConteggio({ count, grande }: Readonly<{ count: number; grande: boolean }>) {
  const colori = CONTEGGIO[fasciaConteggio(count)];
  const lato = grande ? 20 : 14;
  return (
    <View
      style={{
        position: 'absolute',
        top: grande ? -6 : -8,
        right: grande ? -6 : -8,
        minWidth: lato,
        height: lato,
        paddingHorizontal: grande ? 4 : 2,
        borderRadius: lato / 2,
        borderWidth: grande ? 2 : 1,
        borderColor: '#eae0c8',
        backgroundColor: colori.sfondo,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        size="2xs"
        allowFontScaling={false}
        style={{
          fontSize: grande ? 11 : 8,
          fontWeight: '700',
          color: colori.testo,
          includeFontPadding: false,
          textAlignVertical: 'center',
        }}
      >
        {count}
      </Text>
    </View>
  );
}

// Da tablet in su: riquadro con numero in alto, "Oggi" a destra e in basso stato o conteggio.
function RiquadroGrande({
  giorno,
  stato,
  oggi,
  count,
  isBusy,
  vista,
  etichette,
}: Readonly<PropsResaCella & { etichette: EtichetteCalendario }>) {
  const tono = TONI[stato];
  const conBordoOggi = oggi && stato !== 'selezionato';
  return (
    <View
      style={{
        height: ALTEZZA_RIQUADRO[vista],
        borderRadius: 12,
        borderWidth: conBordoOggi ? 2 : 1,
        borderColor: conBordoOggi ? BORDO_OGGI : tono.bordo,
        backgroundColor: tono.sfondo,
        padding: 8,
        justifyContent: 'space-between',
      }}
    >
      <HStack className="items-start justify-between">
        <NumeroGiorno giorno={giorno} stato={stato} size={16} />
        {oggi ? (
          <Text
            size="2xs"
            allowFontScaling={false}
            style={{ fontSize: 10, fontWeight: '700', color: stato === 'selezionato' ? '#ffffff' : '#0284c7' }}
          >
            OGGI
          </Text>
        ) : null}
      </HStack>
      <FondoRiquadro stato={stato} count={count} isBusy={isBusy} vista={vista} etichette={etichette} />
    </View>
  );
}

function FondoRiquadro({
  stato,
  count,
  isBusy,
  vista,
  etichette,
}: Readonly<{
  stato: StatoCella;
  count: number;
  isBusy: boolean;
  vista: VistaCalendario;
  etichette: EtichetteCalendario;
}>) {
  if (isBusy) return <Spinner size="small" />;
  if (stato === 'pieno' || stato === 'segnato') {
    const testo = stato === 'pieno' ? (etichette.pieno ?? 'completo') : (etichette.segnato ?? 'chiuso');
    return (
      <Text
        size="2xs"
        allowFontScaling={false}
        numberOfLines={1}
        className="capitalize"
        style={{ fontSize: 11, fontWeight: '700', color: TONI[stato].testo }}
      >
        {testo}
      </Text>
    );
  }
  if (count <= 0) return null;
  const colori = CONTEGGIO[fasciaConteggio(count)];
  return (
    <VStack className="items-start">
      <View style={{ borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: colori.sfondo }}>
        <Text
          size="2xs"
          allowFontScaling={false}
          style={{ fontSize: vista === 'week' ? 16 : 12, fontWeight: '700', color: colori.testo }}
        >
          {count}
        </Text>
      </View>
      {vista === 'week' ? (
        <Text
          size="2xs"
          allowFontScaling={false}
          style={{ fontSize: 10, color: stato === 'selezionato' ? '#ffffff' : TESTO_SECONDARIO, marginTop: 2 }}
        >
          {count === 1 ? 'prenotazione' : 'prenotazioni'}
        </Text>
      ) : null}
    </VStack>
  );
}

type VoceLegenda = { chiave: string; label: string; sfondo: string; bordo: string };

function Legenda({
  conSelezione,
  conPieni,
  conSegnati,
  conConteggi,
  etichette,
}: Readonly<{
  conSelezione: boolean;
  conPieni: boolean;
  conSegnati: boolean;
  conConteggi: boolean;
  etichette: EtichetteCalendario;
}>) {
  const voci: VoceLegenda[] = [{ chiave: 'oggi', label: 'Oggi', sfondo: '#ffffff', bordo: BORDO_OGGI }];
  if (conSelezione) voci.push({ chiave: 'sel', label: 'Selezionato', sfondo: TONI.selezionato.sfondo, bordo: TONI.selezionato.bordo });
  if (conPieni) voci.push({ chiave: 'pieno', label: etichette.pieno ?? 'completo', sfondo: TONI.pieno.sfondo, bordo: TONI.pieno.bordo });
  if (conSegnati) voci.push({ chiave: 'segnato', label: etichette.segnato ?? 'chiuso', sfondo: TONI.segnato.sfondo, bordo: TONI.segnato.bordo });
  if (conConteggi) {
    voci.push(
      { chiave: 'basso', label: '1-2 prenotazioni', sfondo: CONTEGGIO.basso.sfondo, bordo: CONTEGGIO.basso.sfondo },
      { chiave: 'medio', label: '3-5', sfondo: CONTEGGIO.medio.sfondo, bordo: CONTEGGIO.medio.sfondo },
      { chiave: 'alto', label: '6 o più', sfondo: CONTEGGIO.alto.sfondo, bordo: CONTEGGIO.alto.sfondo }
    );
  }

  return (
    <HStack className="flex-wrap items-center" style={{ columnGap: 16, rowGap: 8 }}>
      {voci.map((voce) => (
        <HStack key={voce.chiave} space="xs" className="items-center">
          <View
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              borderWidth: 2,
              borderColor: voce.bordo,
              backgroundColor: voce.sfondo,
            }}
          />
          <Text size="2xs" className="capitalize" style={{ fontSize: 12, color: TESTO_SECONDARIO }}>
            {voce.label}
          </Text>
        </HStack>
      ))}
    </HStack>
  );
}
