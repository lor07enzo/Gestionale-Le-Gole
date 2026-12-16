import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { StaffUser } from '../../context/AuthContext';
import { Box } from '@/components/ui/box';
import { VStack } from '@/components/ui/vstack';
import { HStack } from '@/components/ui/hstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '@/components/ui/actionsheet';

const appVersion = Constants.expoConfig?.version ?? '1.0.0';

// Stessa soglia di NotificationsBell (`md:`): sotto, foglio dal basso; da qui in su, menu a tendina.
const LARGHEZZA_MENU_TENDINA = 768;
const LARGHEZZA_TENDINA = 300;
// Devono combaciare con l'header di app/staff/_layout.tsx (`max-w-6xl`, `md:px-8`), così la
// tendina si allinea al bordo sinistro del logo che l'ha aperta.
const LARGHEZZA_CONTENITORE = 1152;
const PADDING_CONTENITORE = 32;

function iniziali(user: StaffUser) {
  return user.username.slice(0, 2).toUpperCase() || '??';
}

function PulsanteLogout({ onPress }: Readonly<{ onPress: () => void }>) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-h-11 w-full items-center justify-center rounded-lg bg-destructive/10 hover:bg-destructive/20 active:bg-destructive/20"
    >
      <Text className="font-semibold text-destructive">Logout</Text>
    </Pressable>
  );
}

// Foglio dal basso (telefono): avatar centrato, come prima.
function AccountSheet({
  isOpen,
  onClose,
  user,
  onLogout,
}: Readonly<{ isOpen: boolean; onClose: () => void; user: StaffUser; onLogout: () => void }>) {
  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack space="sm" className="w-full items-center pb-4 pt-1">
          <Box className="h-16 w-16 items-center justify-center rounded-full bg-primary">
            <Text className="text-xl font-bold text-primary-foreground">{iniziali(user)}</Text>
          </Box>
          <VStack space="xs" className="items-center">
            <Heading size="md">{user.username}</Heading>
            <Text size="sm" className="text-muted-foreground">
              {user.email}
            </Text>
          </VStack>
        </VStack>

        <Box className="my-3 h-px w-full bg-border" />

        <Box className="mb-5 w-full">
          <PulsanteLogout onPress={onLogout} />
        </Box>

        <Text className="mb-1 text-center text-xs text-muted-foreground">v{appVersion}</Text>
      </ActionsheetContent>
    </Actionsheet>
  );
}

/**
 * Tendina ancorata sotto il logo (tablet e desktop): un foglio a tutta larghezza dal basso, su uno
 * schermo largo, è lontano dal punto toccato e spreca spazio. `Modal` trasparente perché blocca la
 * pagina come il foglio (trappole-nativo-web.md): tocco fuori, tasto indietro ed Esc chiudono.
 * Dimensioni e colori della scheda inline (componente di layout critico).
 */
function AccountTendina({
  isOpen,
  onClose,
  user,
  onLogout,
  top,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
  user: StaffUser;
  onLogout: () => void;
  top: number;
}>) {
  const insets = useSafeAreaInsets();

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
        accessibilityLabel="Chiudi menu account"
      />
      {/* `pointerEvents: 'box-none'`: i tocchi fuori dalla scheda arrivano allo sfondo sotto. */}
      <View
        style={[
          stili.contenitore,
          { pointerEvents: 'box-none' },
          { marginTop: top + 8, paddingLeft: PADDING_CONTENITORE + insets.left },
        ]}
      >
        <View accessibilityViewIsModal accessibilityLabel="Menu account" style={stili.scheda}>
          <HStack space="md" className="items-center">
            <Box className="h-12 w-12 items-center justify-center rounded-full bg-primary">
              <Text className="text-base font-bold text-primary-foreground">{iniziali(user)}</Text>
            </Box>
            <VStack className="flex-1">
              <Heading size="sm" numberOfLines={1}>
                {user.username}
              </Heading>
              <Text size="xs" className="text-muted-foreground" numberOfLines={1}>
                {user.email}
              </Text>
            </VStack>
          </HStack>

          <View style={stili.divisore} />

          <PulsanteLogout onPress={onLogout} />

          <Text className="mt-3 text-center text-xs text-muted-foreground">v{appVersion}</Text>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Menu dell'account staff (profilo + logout), aperto dal logo della navbar. Sceglie da sé il
 * contenitore in base alla larghezza: foglio dal basso su telefono, tendina da `md:` in su.
 * `ancoraggioTop` = altezza della navbar (safe area inclusa), misurata dal layout con onLayout.
 */
export function AccountMenu({
  isOpen,
  onClose,
  user,
  onLogout,
  ancoraggioTop,
}: Readonly<{
  isOpen: boolean;
  onClose: () => void;
  user: StaffUser;
  onLogout: () => void;
  ancoraggioTop: number;
}>) {
  const { width } = useWindowDimensions();

  if (width >= LARGHEZZA_MENU_TENDINA) {
    return (
      <AccountTendina
        isOpen={isOpen}
        onClose={onClose}
        user={user}
        onLogout={onLogout}
        top={ancoraggioTop}
      />
    );
  }
  return <AccountSheet isOpen={isOpen} onClose={onClose} user={user} onLogout={onLogout} />;
}

const stili = StyleSheet.create({
  contenitore: {
    width: '100%',
    maxWidth: LARGHEZZA_CONTENITORE,
    alignSelf: 'center',
    alignItems: 'flex-start',
  },
  scheda: {
    width: LARGHEZZA_TENDINA,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    // Bianco e non crema: la tendina si stacca dalla pagina crema sotto.
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  divisore: { height: 1, backgroundColor: '#e5e5e5', marginVertical: 12 },
});
