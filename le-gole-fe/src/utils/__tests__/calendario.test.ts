import {
  etichettaAccessibilitaCella,
  fasciaConteggio,
  mesiDelPeriodo,
  righeSettimane,
  soloGiorno,
  statoCella,
  type InputCella,
} from '../calendar';

const OGGI = new Date(2026, 11, 14); // 14 dicembre 2026

function cella(override: Partial<InputCella> = {}): InputCella {
  return {
    date: new Date(2026, 11, 20),
    inCurrentMonth: true,
    selectedDate: null,
    today: OGGI,
    minDay: null,
    maxDay: null,
    isFull: false,
    isMarked: false,
    isBusy: false,
    ...override,
  };
}

describe('statoCella', () => {
  it('giorno qualunque del mese: normale e selezionabile', () => {
    expect(statoCella(cella())).toEqual({ stato: 'normale', disabilitato: false, oggi: false });
  });

  it('riconosce oggi senza cambiarne lo stato', () => {
    expect(statoCella(cella({ date: new Date(2026, 11, 14) }))).toEqual({
      stato: 'normale',
      disabilitato: false,
      oggi: true,
    });
  });

  it('il giorno selezionato vince su pieno e segnato', () => {
    const giorno = new Date(2026, 11, 20);
    const risultato = statoCella(cella({ selectedDate: giorno, isFull: true, isMarked: true }));
    expect(risultato.stato).toBe('selezionato');
  });

  it('un giorno pieno non è selezionabile', () => {
    expect(statoCella(cella({ isFull: true }))).toMatchObject({ stato: 'pieno', disabilitato: true });
  });

  it('un giorno segnato (chiusura) resta selezionabile per riaprirlo', () => {
    expect(statoCella(cella({ isMarked: true }))).toMatchObject({ stato: 'segnato', disabilitato: false });
  });

  it('fuori mese: disabilitato e mai "oggi" né selezionato', () => {
    const fuori = cella({ date: new Date(2026, 11, 14), inCurrentMonth: false, selectedDate: new Date(2026, 11, 14) });
    expect(statoCella(fuori)).toEqual({ stato: 'fuoriMese', disabilitato: true, oggi: false });
  });

  it('prima di minDay o dopo maxDay: disabilitato', () => {
    const min = new Date(2026, 11, 21);
    const max = new Date(2026, 11, 19);
    expect(statoCella(cella({ minDay: min }))).toMatchObject({ stato: 'disabilitato', disabilitato: true });
    expect(statoCella(cella({ maxDay: max }))).toMatchObject({ stato: 'disabilitato', disabilitato: true });
  });

  it('i limiti sono inclusivi', () => {
    const giorno = new Date(2026, 11, 20);
    expect(statoCella(cella({ minDay: giorno, maxDay: giorno })).disabilitato).toBe(false);
  });

  it('un giorno in salvataggio non è toccabile ma mantiene lo stato', () => {
    expect(statoCella(cella({ isMarked: true, isBusy: true }))).toMatchObject({
      stato: 'segnato',
      disabilitato: true,
    });
  });
});

describe('fasciaConteggio', () => {
  it.each([
    [1, 'basso'],
    [2, 'basso'],
    [3, 'medio'],
    [5, 'medio'],
    [6, 'alto'],
    [40, 'alto'],
  ])('%i prenotazioni → %s', (count, fascia) => {
    expect(fasciaConteggio(count)).toBe(fascia);
  });
});

describe('etichettaAccessibilitaCella', () => {
  it('solo la data per un giorno normale senza conteggi', () => {
    expect(etichettaAccessibilitaCella('2026-12-20', 'normale', 0)).toBe('2026-12-20');
  });

  it('usa le etichette di default per pieno e segnato', () => {
    expect(etichettaAccessibilitaCella('2026-12-20', 'pieno', 0)).toBe('2026-12-20, completo');
    expect(etichettaAccessibilitaCella('2026-12-20', 'segnato', 0)).toBe('2026-12-20, chiuso');
  });

  it('singolare e plurale delle prenotazioni', () => {
    expect(etichettaAccessibilitaCella('2026-12-20', 'normale', 1)).toBe('2026-12-20, 1 prenotazione');
    expect(etichettaAccessibilitaCella('2026-12-20', 'selezionato', 4)).toBe(
      '2026-12-20, selezionato, 4 prenotazioni'
    );
  });

  it("aggiunge l'azione del tocco solo dove serve", () => {
    const etichette = { azioneSegnato: 'tocca per riaprire', azioneNormale: 'tocca per chiudere' };
    expect(etichettaAccessibilitaCella('2026-12-20', 'segnato', 0, etichette)).toBe(
      '2026-12-20, chiuso, tocca per riaprire'
    );
    expect(etichettaAccessibilitaCella('2026-12-20', 'normale', 0, etichette)).toBe(
      '2026-12-20, tocca per chiudere'
    );
    expect(etichettaAccessibilitaCella('2026-12-20', 'disabilitato', 0, etichette)).toBe('2026-12-20');
  });
});

describe('righeSettimane', () => {
  it('spezza in righe da 7 mantenendo l’ordine', () => {
    const celle = Array.from({ length: 14 }, (_, i) => i);
    expect(righeSettimane(celle)).toEqual([
      [0, 1, 2, 3, 4, 5, 6],
      [7, 8, 9, 10, 11, 12, 13],
    ]);
  });

  it('una settimana sola resta una riga', () => {
    expect(righeSettimane([1, 2, 3, 4, 5, 6, 7])).toHaveLength(1);
  });
});

describe('mesiDelPeriodo', () => {
  it('vista mese: solo il mese visibile (1-12)', () => {
    expect(mesiDelPeriodo('month', new Date(2026, 11, 1), new Date(2026, 11, 14))).toEqual([
      { anno: 2026, mese: 12 },
    ]);
  });

  it('vista settimana dentro un mese: un solo mese', () => {
    expect(mesiDelPeriodo('week', new Date(2026, 11, 1), new Date(2026, 11, 14))).toEqual([
      { anno: 2026, mese: 12 },
    ]);
  });

  it('vista settimana a cavallo di anno: entrambi i mesi', () => {
    // Lunedì 28 dicembre 2026 → domenica 3 gennaio 2027.
    expect(mesiDelPeriodo('week', new Date(2026, 11, 1), new Date(2026, 11, 28))).toEqual([
      { anno: 2026, mese: 12 },
      { anno: 2027, mese: 1 },
    ]);
  });
});

describe('soloGiorno', () => {
  it("toglie l'ora", () => {
    expect(soloGiorno(new Date(2026, 11, 20, 18, 45))).toEqual(new Date(2026, 11, 20));
  });

  it('null se la data manca', () => {
    expect(soloGiorno(undefined)).toBeNull();
  });
});
