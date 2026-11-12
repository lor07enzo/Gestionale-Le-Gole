import { createOccupazione } from '../services/prenotazioni';
import { distribuisciSuPostazioni } from './piscinaMappa';

// Assegna alla prenotazione appena creata le postazioni scelte dal cliente (nuova prenotazione o
// "Riprenota"), con lettini e sdraie distribuiti tra le postazioni. Best-effort: una postazione
// presa nel frattempo da qualcun altro fallisce da sola (unique postazione+data) e la prenotazione
// resta valida, "Da assegnare" per lo staff. Restituisce quante assegnazioni non sono riuscite.
export async function assegnaPostazioni(params: {
  postazioniIds: string[];
  prenotazioneId: string;
  data: string;
  orario: string;
  clienteNome: string;
  lettini: number;
  sdraie: number;
}): Promise<number> {
  const { postazioniIds, prenotazioneId, data, orario, clienteNome } = params;
  if (postazioniIds.length === 0) return 0;
  const lettiniPerPostazione = distribuisciSuPostazioni(params.lettini, postazioniIds.length);
  const sdraiePerPostazione = distribuisciSuPostazioni(params.sdraie, postazioniIds.length);
  const esiti = await Promise.allSettled(
    postazioniIds.map((postazioneId, index) =>
      createOccupazione({
        postazione: postazioneId,
        data,
        prenotazione: prenotazioneId,
        cliente_nome: clienteNome,
        numero_lettini: lettiniPerPostazione[index],
        numero_sdraie: sdraiePerPostazione[index],
        orario_arrivo_previsto: orario,
        arrivato: false,
      })
    )
  );
  return esiti.filter((esito) => esito.status === 'rejected').length;
}
