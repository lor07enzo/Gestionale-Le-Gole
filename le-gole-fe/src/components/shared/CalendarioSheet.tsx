import { Calendario } from './Calendario';
import { FoglioAdattivo } from './FoglioAdattivo';

type CalendarioSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  /** Chiamata con il giorno scelto; il calendario si chiude da sé subito dopo. */
  onSelect: (date: Date) => void;
  caption: string;
  ariaLabel?: string;
  minDate?: Date;
  maxDate?: Date;
  fullDates?: Record<string, boolean>;
  countsByDate?: Record<string, number>;
  onVisibleMonthChange?: (anno: number, mese: number) => void;
};

// "Scegli il giorno": stesso guscio per tutti i selettori di data dell'app (mappa piscina, padel,
// storico ordini, prenotazioni e riprenotazioni cliente). Foglio dal basso su telefono, finestra
// centrata con il calendario a riquadri grandi da `md:` (FoglioAdattivo + Calendario).
export function CalendarioSheet({
  isOpen,
  onClose,
  selectedDate,
  onSelect,
  caption,
  ariaLabel = 'Scegli il giorno',
  minDate,
  maxDate,
  fullDates,
  countsByDate,
  onVisibleMonthChange,
}: Readonly<CalendarioSheetProps>) {
  return (
    <FoglioAdattivo
      isOpen={isOpen}
      onClose={onClose}
      titolo="Scegli il giorno"
      sottotitolo={caption}
      accessibilityLabel={ariaLabel}
      larghezza={760}
    >
      <Calendario
        selectedDate={selectedDate}
        onSelect={(date) => {
          onSelect(date);
          onClose();
        }}
        minDate={minDate}
        maxDate={maxDate}
        fullDates={fullDates}
        countsByDate={countsByDate}
        onVisibleMonthChange={onVisibleMonthChange}
      />
    </FoglioAdattivo>
  );
}
