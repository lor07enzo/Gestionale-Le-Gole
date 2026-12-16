import { VStack } from '@/components/ui/vstack';
import { FoglioAdattivo } from '../../../shared/FoglioAdattivo';
import { PulsanteAnnulla } from '../../../shared/PulsanteAnnulla';
import { usePiscinaSheets, type PiscinaSheetsValue } from '../../../../context/PiscinaSheetsContext';
import { AddPostazioneForm } from './AddPostazioneForm';
import { AssignPostazioneForm } from './AssignPostazioneForm';
import { OccupantForm } from './OccupantForm';

// Foglio unico per i tre stati mutuamente esclusivi legati a una singola postazione: creazione,
// assegnazione a un cliente in attesa, o modifica dell'occupante già assegnato.
//
// I tre form sotto sono figli di FoglioAdattivo (Actionsheet o Modal), montati tramite un
// OverlayProvider "teleportato" vicino alla radice dell'app (fuori dall'albero di
// PiscinaSheetsProvider, scoped a questa sola schermata) — se quei form chiamassero
// usePiscinaSheets() da sé, l'hook non troverebbe il Provider. PostazioneSheet, invece, è
// instanziato direttamente dentro PiscinaMappaContent (posizione corretta nell'albero): legge
// il context qui e passa il valore già risolto come prop.
// Titolo e sottotitolo li rende FoglioAdattivo (foglio su telefono, finestra da `md:`): i form
// sotto non hanno più un proprio `Heading`.
function intestazione(
  sheetMode: PiscinaSheetsValue['sheetMode'],
  numero: number | undefined
): { titolo: string; sottotitolo?: string } {
  const suffisso = numero === undefined ? '' : ` #${numero}`;
  if (sheetMode === 'add-postazione') {
    return {
      titolo: 'Nuova postazione',
      sottotitolo:
        'Scegli se è un ombrellone o un gazebo: il numero viene assegnato in automatico (il primo libero) e la postazione compare al centro della mappa, pronta da trascinare nella posizione giusta.',
    };
  }
  if (sheetMode === 'assign') return { titolo: `Assegna postazione${suffisso}` };
  if (sheetMode === 'occupant') return { titolo: `Postazione${suffisso}` };
  return { titolo: 'Gestione postazione' };
}

export function PostazioneSheet() {
  const sheets = usePiscinaSheets();
  const { sheetMode, targetPostazione, closeSheet } = sheets;
  const { titolo, sottotitolo } = intestazione(sheetMode, targetPostazione?.numero);

  return (
    <FoglioAdattivo isOpen={sheetMode !== null} onClose={closeSheet} titolo={titolo} sottotitolo={sottotitolo}>
      <VStack space="md" className="w-full">
        {sheetMode === 'add-postazione' ? <AddPostazioneForm sheets={sheets} /> : null}
        {sheetMode === 'assign' ? <AssignPostazioneForm sheets={sheets} /> : null}
        {sheetMode === 'occupant' ? <OccupantForm sheets={sheets} /> : null}

        {/* "Nuova postazione" ha il suo Annulla accanto ad "Aggiungi" (AddPostazioneForm). */}
        {sheetMode === 'add-postazione' ? null : <PulsanteAnnulla onPress={closeSheet} />}
      </VStack>
    </FoglioAdattivo>
  );
}
