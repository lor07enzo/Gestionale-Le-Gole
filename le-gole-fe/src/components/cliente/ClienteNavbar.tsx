import { Image, Pressable } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Icon, LockIcon } from '@/components/ui/icon';

// Nero su trasparente, ritagliato sul cerchio (l'originale è decentrato).
const logo = require('../../../assets/logo-le-gole-tondo.png');

// Colori letterali (invariante 6): la navbar è il segnale principale di "dove sono", non può
// dipendere dalla risoluzione delle variabili CSS di NativeWind. Tono chiaro sky = Area Cliente;
// la navbar staff (app/staff/_layout.tsx) è scura, così le due aree non si confondono mai.
const NAVBAR_BG = '#f0f9ff'; // sky-50
const NAVBAR_BORDER = '#bae6fd'; // sky-200
const ETICHETTA_AREA = '#0369a1'; // sky-700
const PULSANTE_BG = '#0284c7'; // sky-600
const PULSANTE_TESTO = '#ffffff';

export function ClienteNavbar() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();

  // Uno staff già connesso che passa dall'Area Cliente torna alla sua area senza rifare il login.
  const azione = isAuthenticated
    ? { label: 'Area Staff', a11y: "Vai all'Area Staff", onPress: () => router.navigate('/staff') }
    : { label: 'Accedi', a11y: "Accedi all'Area Staff", onPress: () => router.push('/login') };

  return (
    <Box
      style={{
        paddingTop: insets.top,
        backgroundColor: NAVBAR_BG,
        borderBottomWidth: 1,
        borderBottomColor: NAVBAR_BORDER,
      }}
    >
      {/* Testo scuro: ripristina la status bar dopo l'Area Staff, che la rende chiara. */}
      <StatusBar style="dark" />
      <HStack className="mx-auto w-full max-w-5xl items-center justify-between px-4 py-3 md:px-8">
        <Pressable
          className="min-h-11 flex-row items-center gap-2"
          onPress={() => router.navigate('/cliente')}
          accessibilityRole="link"
          accessibilityLabel="Torna alla home dell'Area Cliente"
        >
          {/* Direttamente sulla navbar, senza disco né contenitore tondo con maschera: l'anello
              esterno del PNG è a meno di 1px dal bordo e una maschera tonda lo tagliava. */}
          <Image
            source={logo}
            style={{ width: 40, height: 40 }}
            resizeMode="contain"
            accessibilityLabel="Logo Le Gole"
          />
          <VStack>
            <Heading size="md" className="leading-tight">
              Le Gole
            </Heading>
            <Text
              size="2xs"
              className="font-bold uppercase tracking-widest"
              style={{ color: ETICHETTA_AREA }}
            >
              Area Cliente
            </Text>
          </VStack>
        </Pressable>

        <Pressable
          className="min-h-11 flex-row items-center gap-2 rounded-full px-4"
          style={{ backgroundColor: PULSANTE_BG }}
          onPress={azione.onPress}
          accessibilityRole="button"
          accessibilityLabel={azione.a11y}
        >
          <Icon as={LockIcon} size="sm" color={PULSANTE_TESTO} />
          <Text size="sm" className="font-semibold" style={{ color: PULSANTE_TESTO }}>
            {azione.label}
          </Text>
        </Pressable>
      </HStack>
    </Box>
  );
}
