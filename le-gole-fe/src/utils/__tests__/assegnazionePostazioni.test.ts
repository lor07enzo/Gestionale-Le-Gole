import { createOccupazione } from '../../services/prenotazioni';
import { assegnaPostazioni } from '../assegnazionePostazioni';

jest.mock('../../services/prenotazioni', () => ({
  createOccupazione: jest.fn(),
}));

const createOccupazioneMock = createOccupazione as jest.MockedFunction<typeof createOccupazione>;

const BASE = {
  prenotazioneId: 'pren-1',
  data: '2026-08-15',
  orario: '10:30',
  clienteNome: 'Mario Rossi',
};

describe('assegnaPostazioni', () => {
  beforeEach(() => {
    createOccupazioneMock.mockReset();
  });

  it('una occupazione per postazione, lettini e sdraie distribuiti', async () => {
    createOccupazioneMock.mockResolvedValue({} as never);

    const fallite = await assegnaPostazioni({ ...BASE, postazioniIds: ['p1', 'p2'], lettini: 3, sdraie: 1 });

    expect(fallite).toBe(0);
    expect(createOccupazioneMock).toHaveBeenCalledTimes(2);
    expect(createOccupazioneMock).toHaveBeenNthCalledWith(1, {
      postazione: 'p1',
      data: '2026-08-15',
      prenotazione: 'pren-1',
      cliente_nome: 'Mario Rossi',
      numero_lettini: 2,
      numero_sdraie: 1,
      orario_arrivo_previsto: '10:30',
      arrivato: false,
    });
    expect(createOccupazioneMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ postazione: 'p2', numero_lettini: 1, numero_sdraie: 0 })
    );
  });

  it('una postazione presa nel frattempo non blocca le altre', async () => {
    createOccupazioneMock.mockRejectedValueOnce(new Error('occupata')).mockResolvedValueOnce({} as never);

    const fallite = await assegnaPostazioni({ ...BASE, postazioniIds: ['p1', 'p2'], lettini: 0, sdraie: 0 });

    expect(fallite).toBe(1);
    expect(createOccupazioneMock).toHaveBeenCalledTimes(2);
  });

  it('senza postazioni non chiama il backend', async () => {
    const fallite = await assegnaPostazioni({ ...BASE, postazioniIds: [], lettini: 2, sdraie: 0 });

    expect(fallite).toBe(0);
    expect(createOccupazioneMock).not.toHaveBeenCalled();
  });
});
