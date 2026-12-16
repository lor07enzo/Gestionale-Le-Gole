import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { CloseIcon, Icon } from '@/components/ui/icon';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';

// Stessa soglia di MenuAzioni/AccountMenu/NotificationsBell (`md:`).
const LARGHEZZA_FINESTRA_DA = 768;

type FoglioAdattivoProps = {
  isOpen: boolean;
  onClose: () => void;
  titolo: string;
  sottotitolo?: string;
  /** Larghezza massima della finestra centrata (da `md:`). */
  larghezza?: number;
  /** Etichetta per i lettori di schermo; di default il titolo. */
  accessibilityLabel?: string;
  /** Azione secondaria accanto al titolo (es. "Cancella tutti" nei filtri). */
  azioneIntestazione?: ReactNode;
  children: ReactNode;
};

/**
 * Contenitore per i form staff: foglio dal basso su telefono, finestra centrata da `md:` in su
 * (un foglio largo quanto lo schermo, su tablet e desktop, allunga i campi a dismisura e lascia il
 * form lontano dal centro della pagina). Il titolo lo rende il componente, non i figli.
 * Finestra: `Modal` trasparente (blocca la pagina come il foglio), tocco fuori, tasto indietro ed
 * Esc chiudono; colori e dimensioni inline (componente di layout critico).
 */
export function FoglioAdattivo({
  isOpen,
  onClose,
  titolo,
  sottotitolo,
  larghezza = 560,
  accessibilityLabel,
  azioneIntestazione,
  children,
}: Readonly<FoglioAdattivoProps>) {
  const { width, height } = useWindowDimensions();
  const etichetta = accessibilityLabel ?? titolo;

  if (width >= LARGHEZZA_FINESTRA_DA) {
    return (
      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={onClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={stili.radice}
        >
          <Pressable
            style={[StyleSheet.absoluteFill, stili.sfondo]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Chiudi"
          />
          <View
            accessibilityViewIsModal
            accessibilityLabel={etichetta}
            style={[stili.finestra, { width: Math.min(larghezza, width - 48), maxHeight: height * 0.88 }]}
          >
            {/* `View` RN e non `HStack`: sul web `HStack` è un div con `flex-shrink: 1` di default,
                e a finestra piena l'intestazione si schiacciava sotto il contenuto che scorre,
                tagliando il sottotitolo. Qui `flexShrink: 0` la tiene sempre intera. */}
            <View style={stili.intestazione}>
              <VStack className="flex-1">
                <Heading size="lg">{titolo}</Heading>
                {sottotitolo ? (
                  <Text size="sm" className="text-muted-foreground">
                    {sottotitolo}
                  </Text>
                ) : null}
              </VStack>
              {azioneIntestazione ? <View style={stili.azioneIntestazione}>{azioneIntestazione}</View> : null}
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Chiudi"
                className="h-11 w-11 items-center justify-center rounded-full hover:bg-sky-50 active:bg-sky-100"
              >
                <Icon as={CloseIcon} size="md" color="#0369a1" />
              </Pressable>
            </View>
            {/* Barra di scorrimento nascosta sul web: quella del browser, grigia e a tutta altezza,
                stonava con la finestra arrotondata. Su nativo resta l'indicatore sottile di sistema. */}
            <ScrollView
              style={stili.scroll}
              contentContainerStyle={stili.corpo}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={Platform.OS !== 'web'}
            >
              {children}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  }

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent className="max-h-[85vh]" aria-label={etichetta}>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <ActionsheetScrollView className="w-full">
          <VStack space="md" className="w-full pb-6">
            <HStack space="md" className="items-start">
              <VStack className="flex-1">
                <Heading size="md">{titolo}</Heading>
                {sottotitolo ? (
                  <Text size="xs" className="text-muted-foreground">
                    {sottotitolo}
                  </Text>
                ) : null}
              </VStack>
              {azioneIntestazione}
            </HStack>
            {children}
          </VStack>
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const stili = StyleSheet.create({
  radice: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sfondo: { backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  finestra: {
    borderRadius: 20,
    // Crema dell'app (`--background`), come il foglio dal basso.
    backgroundColor: '#eae0c8',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 24,
  },
  // Centrata sull'altezza della X (44px), accanto al titolo.
  azioneIntestazione: { minHeight: 44, justifyContent: 'center' },
  intestazione: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flexShrink: 0,
    paddingLeft: 24,
    paddingRight: 12,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#d6ccb4',
  },
  // Lo scroll si restringe (non l'intestazione) quando il contenuto supera l'altezza massima.
  scroll: { flexShrink: 1 },
  corpo: { padding: 24, gap: 16 },
});
