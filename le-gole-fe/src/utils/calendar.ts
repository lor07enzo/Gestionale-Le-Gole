import { addDays, isSameDay } from './piscinaMappa';

export type CalendarDay = { date: Date; inCurrentMonth: boolean };

export const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

export function formatMonthLabel(date: Date): string {
  const label = date.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

// Griglia di settimane complete (lunedì primo giorno), con riempimento mese prec./succ. marcato `inCurrentMonth: false`.
export function buildMonthGrid(monthStart: Date): CalendarDay[] {
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // 0 = lunedì
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalendarDay[] = [];
  for (let i = firstWeekday; i > 0; i--) {
    cells.push({ date: addDays(new Date(year, month, 1), -i), inCurrentMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: new Date(year, month, day), inCurrentMonth: true });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: addDays(cells[cells.length - 1].date, 1), inCurrentMonth: false });
  }
  return cells;
}

export function startOfWeek(date: Date): Date {
  const weekday = (date.getDay() + 6) % 7; // 0 = lunedì
  return addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), -weekday);
}

export function addWeeks(date: Date, delta: number): Date {
  return addDays(date, delta * 7);
}

// Riga di 7 giorni da weekStart. `inCurrentMonth: true` su tutte le celle: nessun riempimento da disabilitare.
export function buildWeekGrid(weekStart: Date): CalendarDay[] {
  return Array.from({ length: 7 }, (_, i) => ({
    date: addDays(weekStart, i),
    inCurrentMonth: true,
  }));
}

// Elenco di date ISO (giorni chiusi/pieni restituiti dal backend) → mappa per `fullDates`.
export function dateToMap(dateIso: string[]): Record<string, boolean> {
  return Object.fromEntries(dateIso.map((iso) => [iso, true]));
}

export function formatWeekLabel(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const sameMonth =
    weekStart.getMonth() === weekEnd.getMonth() && weekStart.getFullYear() === weekEnd.getFullYear();
  const startLabel = weekStart.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: sameMonth ? undefined : 'short',
  });
  const endLabel = weekEnd.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}

// ---------------------------------------------------------------------------------------------
// Stato di una cella del calendario condiviso (`Calendario.tsx`). Funzioni pure: la resa (cerchio
// su telefono, riquadro da tablet in su) traduce lo stato in colori con una tabella, senza logica.

export type VistaCalendario = 'month' | 'week';

/** Priorità: selezionato > pieno > segnato > fuori mese > fuori intervallo > normale. */
export type StatoCella = 'selezionato' | 'pieno' | 'segnato' | 'fuoriMese' | 'disabilitato' | 'normale';

export type FasciaConteggio = 'basso' | 'medio' | 'alto';

export type InputCella = {
  date: Date;
  inCurrentMonth: boolean;
  selectedDate: Date | null;
  today: Date;
  minDay: Date | null;
  maxDay: Date | null;
  /** Giorno "tutto prenotato"/chiuso al canale: non selezionabile. */
  isFull: boolean;
  /** Giorno evidenziato ma selezionabile (es. giorno di chiusura, da riaprire con un tocco). */
  isMarked: boolean;
  /** Giorno con un'operazione in corso (es. salvataggio della chiusura). */
  isBusy: boolean;
};

export type StatoCellaCalcolato = { stato: StatoCella; disabilitato: boolean; oggi: boolean };

function isFuoriIntervallo(date: Date, minDay: Date | null, maxDay: Date | null): boolean {
  return (minDay !== null && date < minDay) || (maxDay !== null && date > maxDay);
}

export function statoCella(input: InputCella): StatoCellaCalcolato {
  const { date, inCurrentMonth, selectedDate, today, minDay, maxDay, isFull, isMarked, isBusy } = input;
  const fuoriIntervallo = isFuoriIntervallo(date, minDay, maxDay);
  const disabilitato = !inCurrentMonth || fuoriIntervallo || isFull || isBusy;
  const oggi = inCurrentMonth && isSameDay(date, today);

  let stato: StatoCella = 'normale';
  if (inCurrentMonth && selectedDate !== null && isSameDay(date, selectedDate)) stato = 'selezionato';
  else if (!inCurrentMonth) stato = 'fuoriMese';
  else if (isFull) stato = 'pieno';
  else if (isMarked) stato = 'segnato';
  else if (fuoriIntervallo) stato = 'disabilitato';

  return { stato, disabilitato, oggi };
}

// Soglie del conteggio prenotazioni per giorno (staff): verde 1-2, ambra 3-5, rosa 6+.
export function fasciaConteggio(count: number): FasciaConteggio {
  if (count >= 6) return 'alto';
  if (count >= 3) return 'medio';
  return 'basso';
}

export type EtichetteCalendario = {
  /** Testo per i giorni pieni (default "completo"). */
  pieno?: string;
  /** Testo per i giorni segnati (default "chiuso"). */
  segnato?: string;
  /** Suggerimento per lettori di schermo sul tocco di un giorno segnato/normale. */
  azioneSegnato?: string;
  azioneNormale?: string;
};

export function etichettaAccessibilitaCella(
  iso: string,
  stato: StatoCella,
  count: number,
  etichette: EtichetteCalendario = {}
): string {
  const parti = [iso];
  if (stato === 'pieno') parti.push(etichette.pieno ?? 'completo');
  if (stato === 'segnato') parti.push(etichette.segnato ?? 'chiuso');
  if (stato === 'selezionato') parti.push('selezionato');
  if (count > 0) parti.push(count === 1 ? '1 prenotazione' : `${count} prenotazioni`);
  if (stato === 'segnato' && etichette.azioneSegnato) parti.push(etichette.azioneSegnato);
  if (stato === 'normale' && etichette.azioneNormale) parti.push(etichette.azioneNormale);
  return parti.join(', ');
}

/** Spezza le celle in righe da 7 (una per settimana). */
export function righeSettimane<T>(celle: T[]): T[][] {
  return Array.from({ length: Math.ceil(celle.length / 7) }, (_, i) => celle.slice(i * 7, i * 7 + 7));
}

/**
 * Mesi (anno, mese 1-12) coperti dal periodo visibile: uno in vista mese, uno o due in vista
 * settimana (una settimana a cavallo di due mesi richiede i conteggi di entrambi).
 */
export function mesiDelPeriodo(
  vista: VistaCalendario,
  meseVisibile: Date,
  inizioSettimana: Date
): Array<{ anno: number; mese: number }> {
  if (vista === 'month') return [{ anno: meseVisibile.getFullYear(), mese: meseVisibile.getMonth() + 1 }];
  const fine = addDays(inizioSettimana, 6);
  const inizio = { anno: inizioSettimana.getFullYear(), mese: inizioSettimana.getMonth() + 1 };
  const ultimo = { anno: fine.getFullYear(), mese: fine.getMonth() + 1 };
  const stessoMese = inizio.anno === ultimo.anno && inizio.mese === ultimo.mese;
  return stessoMese ? [inizio] : [inizio, ultimo];
}

/** Giorno senza ora (mezzanotte locale), per confronti di intervallo; null se assente. */
export function soloGiorno(date: Date | undefined): Date | null {
  return date ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : null;
}
