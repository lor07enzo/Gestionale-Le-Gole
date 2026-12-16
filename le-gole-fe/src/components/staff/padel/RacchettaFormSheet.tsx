import { useEffect, useState } from 'react';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { Input, InputField } from '@/components/ui/input';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  createRacchettaPadel,
  updateRacchettaPadel,
  type RacchettaPadel,
} from '../../../services/padel';
import { extractErrorMessage } from '../../../utils/errors';
import { FoglioAdattivo } from '../../shared/FoglioAdattivo';
import { PulsanteAnnulla } from '../../shared/PulsanteAnnulla';

type RacchettaFormSheetProps = {
  isOpen: boolean;
  /** null = creazione, altrimenti modifica della racchetta passata. */
  racchetta: RacchettaPadel | null;
  onClose: () => void;
  onSaved: (racchetta: RacchettaPadel, isNuova: boolean) => void;
};

export function RacchettaFormSheet({ isOpen, racchetta, onClose, onSaved }: Readonly<RacchettaFormSheetProps>) {
  const [nome, setNome] = useState('');
  const [prezzo, setPrezzo] = useState('');
  const [pezzi, setPezzi] = useState('1');
  const [disponibile, setDisponibile] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNome(racchetta?.nome ?? '');
    setPrezzo(racchetta ? racchetta.prezzo_noleggio.replace('.', ',') : '');
    setPezzi(racchetta ? String(racchetta.quantita_disponibile) : '1');
    setDisponibile(racchetta ? racchetta.disponibile : true);
    setError(null);
  }, [isOpen, racchetta]);

  const handleSave = async () => {
    const nomePulito = nome.trim();
    const prezzoNumero = Number.parseFloat(prezzo.replace(',', '.'));
    const pezziNumero = Number.parseInt(pezzi, 10);

    if (!nomePulito) {
      setError('Inserisci la marca (ed eventualmente il modello).');
      return;
    }
    if (!Number.isFinite(prezzoNumero) || prezzoNumero < 0) {
      setError('Inserisci un prezzo di noleggio valido.');
      return;
    }
    if (!Number.isFinite(pezziNumero) || pezziNumero < 1) {
      setError('Serve almeno un pezzo disponibile.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      const payload = {
        nome: nomePulito,
        prezzo_noleggio: prezzo.replace(',', '.'),
        quantita_disponibile: pezziNumero,
        disponibile,
      };
      const salvata = racchetta
        ? await updateRacchettaPadel(racchetta.id, payload)
        : await createRacchettaPadel(payload);
      onSaved(salvata, racchetta === null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Impossibile salvare la racchetta.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FoglioAdattivo
      isOpen={isOpen}
      onClose={onClose}
      titolo={racchetta ? 'Modifica racchetta' : 'Nuova racchetta'}
      larghezza={520}
    >
      <VStack space="md" className="w-full">
        <VStack space="xs">
          <Text size="sm" className="font-medium">
            Marca e modello
          </Text>
          <Input>
            <InputField
              placeholder="Es. Babolat Air Viper"
              value={nome}
              onChangeText={setNome}
              autoCapitalize="words"
            />
          </Input>
        </VStack>

        <HStack space="md" className="items-start">
          <VStack space="xs" className="flex-1">
            <Text size="sm" className="font-medium">
              Noleggio (€)
            </Text>
            <Input>
              <InputField
                placeholder="Es. 6,00"
                keyboardType="decimal-pad"
                value={prezzo}
                onChangeText={(next) => setPrezzo(next.replaceAll(/[^0-9.,]/g, ''))}
              />
            </Input>
          </VStack>
          <VStack space="xs" className="flex-1">
            <Text size="sm" className="font-medium">
              Pezzi
            </Text>
            <Input>
              <InputField
                placeholder="Es. 4"
                keyboardType="numeric"
                maxLength={3}
                value={pezzi}
                onChangeText={(next) => setPezzi(next.replaceAll(/\D/g, ''))}
              />
            </Input>
          </VStack>
        </HStack>
        <Text size="2xs" className="text-muted-foreground">
          I pezzi limitano quante racchette di questa marca si possono noleggiare in una partita.
        </Text>

        <HStack space="sm" className="items-center justify-between rounded-xl border border-sky-100 bg-sky-50 p-3">
          <VStack className="flex-1">
            <Text size="sm" className="font-medium">
              Disponibile al noleggio
            </Text>
            <Text size="2xs" className="text-muted-foreground">
              Se disattivata resta a catalogo ma i clienti non possono sceglierla.
            </Text>
          </VStack>
          <Switch value={disponibile} onValueChange={setDisponibile} />
        </HStack>

        {error ? (
          <Text size="xs" className="text-destructive">
            {error}
          </Text>
        ) : null}

        {/* Telefono: Aggiungi sopra, Annulla sotto. Da `md:` affiancati in basso a destra, come
            negli altri form staff. */}
        <Box className="w-full flex-col gap-2 md:flex-row-reverse">
          <Button className="min-h-11 md:min-w-44" onPress={handleSave} disabled={isSaving} isDisabled={isSaving}>
            {isSaving ? <ButtonSpinner /> : <ButtonText>{racchetta ? 'Salva' : 'Aggiungi'}</ButtonText>}
          </Button>
          <PulsanteAnnulla onPress={onClose} disabled={isSaving} />
        </Box>
      </VStack>
    </FoglioAdattivo>
  );
}
