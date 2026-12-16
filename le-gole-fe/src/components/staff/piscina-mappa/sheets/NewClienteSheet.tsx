import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { Input, InputField } from '@/components/ui/input';
import { TelefonoInput } from '../../../shared/TelefonoInput';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { ClockIcon, Icon, PhoneIcon } from '@/components/ui/icon';
import { FoglioAdattivo } from '../../../shared/FoglioAdattivo';
import { PulsanteAnnulla } from '../../../shared/PulsanteAnnulla';
import { usePiscinaMappaData } from '../../../../context/PiscinaMappaDataContext';
import { usePiscinaSheets } from '../../../../context/PiscinaSheetsContext';
import { formatOrarioInput } from '../../../../utils/piscinaMappa';

function RequiredLabel({ children }: Readonly<{ children: string }>) {
  return (
    <HStack space="xs" className="items-center">
      <Text size="sm" className="font-medium">
        {children}
      </Text>
      <Text size="xs" className="text-destructive">
        *
      </Text>
    </HStack>
  );
}

// Cella della griglia "Cosa prenota" (cella + margine negativo, mai `gap` con frazioni):
// 2 colonne su telefono, 4 da `md:`.
function CampoNumero({
  label,
  value,
  onChangeText,
}: Readonly<{ label: string; value: string; onChangeText: (text: string) => void }>) {
  return (
    <Box className="w-1/2 p-1.5 md:w-1/4">
      <VStack space="xs">
        <Text size="sm" className="font-medium" numberOfLines={2}>
          {label}
        </Text>
        <Input className="bg-white">
          <InputField keyboardType="numeric" value={value} onChangeText={onChangeText} />
        </Input>
      </VStack>
    </Box>
  );
}

export function NewClienteSheet() {
  const { inventario } = usePiscinaMappaData();
  const {
    isPastDate,
    isNewClienteSheetOpen,
    newClienteForm,
    updateNewClienteForm,
    newClienteError,
    isSubmittingNewCliente,
    confirmCreateCliente,
    closeNewClienteSheet,
  } = usePiscinaSheets();

  return (
    <FoglioAdattivo
      isOpen={isNewClienteSheetOpen}
      onClose={closeNewClienteSheet}
      titolo="Nuovo cliente"
      sottotitolo="Crea l'anagrafica e una prenotazione già confermata: se prenota ombrellone o gazebo, resterà selezionato per assegnarlo subito a una postazione libera sulla mappa."
      larghezza={680}
    >
      <VStack space="md" className="w-full">
        <VStack space="sm" className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3">
          <Text size="xs" className="font-bold uppercase tracking-wide text-sky-700">
            Dati cliente
          </Text>

          <VStack space="xs">
            <RequiredLabel>Nome cliente</RequiredLabel>
            <Input>
              <InputField
                placeholder="Nome e cognome"
                value={newClienteForm.nome}
                onChangeText={(text) => updateNewClienteForm({ nome: text })}
              />
            </Input>
          </VStack>

          <VStack space="xs">
            <HStack space="xs" className="items-center">
              <Icon as={PhoneIcon} size="sm" className="text-sky-700" />
              <Text size="sm" className="font-medium">
                Telefono
              </Text>
              <Text size="xs" className="text-destructive">
                *
              </Text>
            </HStack>
            <TelefonoInput
              value={newClienteForm.telefono}
              onChangeText={(text) => updateNewClienteForm({ telefono: text })}
            />
          </VStack>

          <VStack space="xs">
            <HStack space="xs" className="items-center">
              <Text size="sm" className="font-medium">
                Note
              </Text>
              <Text size="xs" className="text-muted-foreground">
                (opzionale)
              </Text>
            </HStack>
            <Input>
              <InputField
                placeholder="Es. allergie, richieste particolari..."
                value={newClienteForm.note}
                onChangeText={(text) => updateNewClienteForm({ note: text })}
              />
            </Input>
          </VStack>

          <VStack space="xs">
            <HStack space="xs" className="items-center">
              <Icon as={ClockIcon} size="sm" className="text-sky-700" />
              <Text size="sm" className="font-medium">
                Orario di arrivo previsto
              </Text>
              <Text size="xs" className="text-destructive">
                *
              </Text>
            </HStack>
            <Input>
              <InputField
                placeholder="Es. 15:30"
                keyboardType="numeric"
                maxLength={5}
                value={newClienteForm.orarioArrivo}
                onChangeText={(text) =>
                  updateNewClienteForm({ orarioArrivo: formatOrarioInput(newClienteForm.orarioArrivo, text) })
                }
              />
            </Input>
          </VStack>
        </VStack>

        <VStack space="sm" className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3">
          <Text size="xs" className="font-bold uppercase tracking-wide text-sky-700">
            Cosa prenota
          </Text>

          <Box className="-m-1.5 flex-row flex-wrap">
            <CampoNumero
              label="Ingressi interi"
              value={newClienteForm.ingressi}
              onChangeText={(text) => updateNewClienteForm({ ingressi: text })}
            />
            {inventario && Number.parseFloat(inventario.prezzo_ingresso_ridotto) > 0 ? (
              <CampoNumero
                label={`Ridotti (dalle ${inventario.orario_inizio_ridotto.slice(0, 5)})`}
                value={newClienteForm.ingressiRidotti}
                onChangeText={(text) => updateNewClienteForm({ ingressiRidotti: text })}
              />
            ) : null}
            {inventario && Number.parseFloat(inventario.prezzo_ingresso_bambino) > 0 ? (
              <>
                <CampoNumero
                  label={`Bambini (${inventario.eta_minima_bambino}-${inventario.eta_massima_bambino} anni)`}
                  value={newClienteForm.ingressiBambini}
                  onChangeText={(text) => updateNewClienteForm({ ingressiBambini: text })}
                />
                <CampoNumero
                  label={`Gratuiti (sotto ${inventario.eta_minima_bambino} anni)`}
                  value={newClienteForm.ingressiGratuiti}
                  onChangeText={(text) => updateNewClienteForm({ ingressiGratuiti: text })}
                />
              </>
            ) : null}
          </Box>
          <Box className="-m-1.5 flex-row flex-wrap">
            <CampoNumero
              label="Ombrelloni"
              value={newClienteForm.ombrellone}
              onChangeText={(text) => updateNewClienteForm({ ombrellone: text })}
            />
            <CampoNumero
              label="Gazebi"
              value={newClienteForm.gazebo}
              onChangeText={(text) => updateNewClienteForm({ gazebo: text })}
            />
            <CampoNumero
              label="Lettini"
              value={newClienteForm.lettino}
              onChangeText={(text) => updateNewClienteForm({ lettino: text })}
            />
            <CampoNumero
              label="Sdraie"
              value={newClienteForm.sdraia}
              onChangeText={(text) => updateNewClienteForm({ sdraia: text })}
            />
          </Box>
        </VStack>

        {newClienteError ? (
          <Text size="sm" className="text-center text-destructive">
            {newClienteError}
          </Text>
        ) : null}
        {/* Telefono: Crea sopra, Annulla sotto. Da `md:` affiancati in basso a destra. */}
        <Box className="w-full flex-col gap-2 md:flex-row-reverse">
          <Button
            onPress={confirmCreateCliente}
            disabled={isSubmittingNewCliente || isPastDate}
            className="md:min-w-44"
          >
            {isSubmittingNewCliente ? <ButtonSpinner /> : <ButtonText>Crea cliente</ButtonText>}
          </Button>
          <PulsanteAnnulla onPress={closeNewClienteSheet} />
        </Box>
      </VStack>
    </FoglioAdattivo>
  );
}
