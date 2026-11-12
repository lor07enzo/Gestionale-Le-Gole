import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Il driver nativo non esiste sul web: lì l'animazione gira in JS.
const DRIVER_NATIVO = Platform.OS !== 'web';
const DURATA_APERTURA = 220;
const DURATA_CHIUSURA = 180;

/**
 * Scheda che entra dal lato destro dello schermo, alternativa all'Actionsheet sugli schermi medi
 * e grandi (da `md:`), dove un foglio dal basso largo quanto la finestra spreca spazio.
 *
 * Un `Modal` trasparente (web, Android, iOS) con animazione `Animated`: niente librerie in più.
 * Qui il `Modal` è corretto perché la scheda blocca la pagina sotto come il foglio; per un
 * overlay non bloccante resta da evitare (trappole-nativo-web.md). Tocco fuori, tasto indietro
 * Android ed Esc sul web chiudono. Padding della safe area in alto, a destra e in basso: dentro il
 * Modal la pagina non la riserva più. Colori e dimensioni inline (componente di layout critico).
 */
export function PannelloLaterale({
  isOpen,
  onClose,
  accessibilityLabel,
  larghezza = 420,
  children,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
  accessibilityLabel: string;
  larghezza?: number;
  children: ReactNode;
}>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const larghezzaScheda = Math.min(larghezza, Math.round(width * 0.9));
  const progresso = useRef(new Animated.Value(0)).current;
  // Il Modal resta montato durante l'animazione di chiusura, poi sparisce.
  const [montato, setMontato] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setMontato(true);
      Animated.timing(progresso, {
        toValue: 1,
        duration: DURATA_APERTURA,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: DRIVER_NATIVO,
      }).start();
      return;
    }
    Animated.timing(progresso, {
      toValue: 0,
      duration: DURATA_CHIUSURA,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: DRIVER_NATIVO,
    }).start(({ finished }) => {
      if (finished) setMontato(false);
    });
  }, [isOpen, progresso]);

  if (!montato) return null;

  const traslazione = progresso.interpolate({ inputRange: [0, 1], outputRange: [larghezzaScheda, 0] });
  const opacitaSfondo = progresso.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] });

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={stili.radice}>
        <Animated.View style={[StyleSheet.absoluteFill, stili.sfondo, { opacity: opacitaSfondo }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Chiudi"
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={accessibilityLabel}
          style={[
            stili.scheda,
            {
              width: larghezzaScheda,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
              paddingRight: insets.right,
              transform: [{ translateX: traslazione }],
            },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const stili = StyleSheet.create({
  radice: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end' },
  sfondo: { backgroundColor: '#000000' },
  scheda: {
    height: '100%',
    // Stesso crema dell'app e del foglio dal basso (`--background`).
    backgroundColor: '#eae0c8',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: -4, height: 0 },
    elevation: 16,
  },
});
