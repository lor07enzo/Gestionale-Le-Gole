import { useEffect, useState, type ComponentProps, type RefObject } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetIcon,
  ActionsheetItem,
  ActionsheetItemText,
} from '@/components/ui/actionsheet';

export type TonoAzione = 'normale' | 'avviso' | 'pericolo';

export type Azione = {
  label: string;
  onPress: () => void;
  icon?: ComponentProps<typeof Icon>['as'];
  tono?: TonoAzione;
};

// Stessa soglia di AccountMenu/NotificationsBell (`md:`).
const LARGHEZZA_TENDINA_DA = 768;
const LARGHEZZA_MENU = 240;
const MARGINE = 8;

// Colori letterali (componente di layout critico, dentro un Modal).
const COLORI: Record<TonoAzione, string> = {
  normale: '#0c4a6e', // sky-900
  avviso: '#b45309', // amber-700
  pericolo: '#dc2626', // red-600
};
const COLORI_ICONA: Record<TonoAzione, string> = {
  normale: '#0369a1', // sky-700
  avviso: '#b45309',
  pericolo: '#dc2626',
};
const CLASSI_ICONA_FOGLIO: Record<TonoAzione, string> = {
  normale: 'text-sky-700',
  avviso: 'text-amber-700',
  pericolo: 'text-destructive',
};
const CLASSI_TESTO_FOGLIO: Record<TonoAzione, string> = {
  normale: '',
  avviso: 'text-amber-700',
  pericolo: 'text-destructive',
};

type Rettangolo = { x: number; y: number; width: number; height: number };

type MenuAzioniProps = {
  isOpen: boolean;
  onClose: () => void;
  titolo: string;
  azioni: Azione[];
  /** Pulsante che apre il menu (i tre puntini): la tendina si apre attaccata a lui. */
  ancora: RefObject<View | null>;
};

/**
 * Menu di azioni (Modifica / Nascondi / Elimina…) aperto dai tre puntini. Su telefono resta il
 * foglio dal basso; da `md:` una tendina ancorata al pulsante, allineata al suo bordo destro, che
 * si apre sopra se sotto non c'è spazio. Ogni azione chiude il menu prima di eseguirsi.
 */
export function MenuAzioni({ isOpen, onClose, titolo, azioni, ancora }: Readonly<MenuAzioniProps>) {
  const { width } = useWindowDimensions();

  const esegui = (azione: Azione) => {
    onClose();
    azione.onPress();
  };

  if (width >= LARGHEZZA_TENDINA_DA) {
    return <Tendina isOpen={isOpen} onClose={onClose} titolo={titolo} azioni={azioni} ancora={ancora} esegui={esegui} />;
  }

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent aria-label={`Azioni per ${titolo}`}>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        <VStack space="xs" className="w-full pb-4 pt-1">
          <Heading size="sm" className="px-1 pb-2">
            {titolo}
          </Heading>
          {azioni.map((azione) => {
            const tono = azione.tono ?? 'normale';
            return (
              <ActionsheetItem key={azione.label} onPress={() => esegui(azione)}>
                {azione.icon ? <ActionsheetIcon as={azione.icon} className={CLASSI_ICONA_FOGLIO[tono]} /> : null}
                <ActionsheetItemText className={CLASSI_TESTO_FOGLIO[tono]}>{azione.label}</ActionsheetItemText>
              </ActionsheetItem>
            );
          })}
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

function Tendina({
  isOpen,
  onClose,
  titolo,
  azioni,
  ancora,
  esegui,
}: Readonly<MenuAzioniProps & { esegui: (azione: Azione) => void }>) {
  const { width, height } = useWindowDimensions();
  const [rettangolo, setRettangolo] = useState<Rettangolo | null>(null);
  const [altezzaMenu, setAltezzaMenu] = useState<number | null>(null);

  // Misura il pulsante a ogni apertura: la pagina può essere scrollata nel frattempo.
  useEffect(() => {
    if (!isOpen) {
      setRettangolo(null);
      setAltezzaMenu(null);
      return;
    }
    ancora.current?.measureInWindow((x, y, w, h) => setRettangolo({ x, y, width: w, height: h }));
  }, [isOpen, ancora]);

  let posizione: { top: number; left: number } | null = null;
  if (rettangolo) {
    const left = Math.min(
      Math.max(rettangolo.x + rettangolo.width - LARGHEZZA_MENU, MARGINE),
      width - LARGHEZZA_MENU - MARGINE
    );
    const sotto = rettangolo.y + rettangolo.height + 4;
    const sopra = rettangolo.y - 4 - (altezzaMenu ?? 0);
    const entraSotto = altezzaMenu === null || sotto + altezzaMenu <= height - MARGINE;
    posizione = { left, top: entraSotto || sopra < MARGINE ? sotto : sopra };
  }

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Chiudi menu"
      />
      {posizione ? (
        <View
          accessibilityViewIsModal
          accessibilityLabel={`Azioni per ${titolo}`}
          onLayout={(e) => setAltezzaMenu(e.nativeEvent.layout.height)}
          // Invisibile finché non si conosce l'altezza: serve a decidere se aprirla sopra.
          style={[stili.menu, posizione, { opacity: altezzaMenu === null ? 0 : 1 }]}
        >
          <Text size="xs" numberOfLines={1} style={stili.titolo}>
            {titolo}
          </Text>
          {azioni.map((azione) => {
            const tono = azione.tono ?? 'normale';
            return (
              <Pressable
                key={azione.label}
                onPress={() => esegui(azione)}
                accessibilityRole="menuitem"
                className="min-h-11 flex-row items-center gap-3 rounded-lg px-3 hover:bg-sky-50 active:bg-sky-100"
              >
                {azione.icon ? <Icon as={azione.icon} size="sm" color={COLORI_ICONA[tono]} /> : null}
                <Text size="sm" className="font-medium" style={{ color: COLORI[tono] }}>
                  {azione.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Modal>
  );
}

const stili = StyleSheet.create({
  menu: {
    position: 'absolute',
    width: LARGHEZZA_MENU,
    padding: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#bae6fd', // sky-200
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  titolo: {
    color: '#64748b', // slate-500
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 4,
  },
});
