import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { StaffNotificationsProvider } from '../../src/context/StaffNotificationsContext';
import { NotificationsBanner, NotificationsBell } from '../../src/components/staff/NotificationsBell';
import { AccountMenu } from '../../src/components/staff/AccountMenu';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Spinner } from '@/components/ui/spinner';
import { Icon, SearchIcon } from '@/components/ui/icon';

// Versione ritagliata sul cerchio del logo: nell'originale il cerchio è spostato verso l'alto
// rispetto al centro del PNG, e dentro il tondo bianco appariva decentrato.
const logo = require('../../assets/logo-le-gole-tondo.png');

// Colori letterali (invariante 6): la navbar è il segnale principale dell'area in cui ci si trova.
const NAVBAR_BG = '#0f172a'; // slate-900
const NAVBAR_BORDER = '#1e293b'; // slate-800
const NAVBAR_TESTO = '#ffffff';
const NAVBAR_AZIONE = '#7dd3fc'; // sky-300: leggibile su slate-900
const ETICHETTA_AREA = '#fcd34d'; // amber-300

export default function StaffLayout() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  // Altezza della navbar (safe area inclusa): la tendina account da `md:` in su si apre appena sotto.
  const [altezzaNavbar, setAltezzaNavbar] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/cliente');
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading || !user) {
    return (
      <Box className="flex-1 items-center justify-center bg-background">
        <Spinner size="large" />
      </Box>
    );
  }

  const handleLogout = async () => {
    setIsAccountMenuOpen(false);
    await logout();
    router.replace('/cliente');
  };

  return (
    <StaffNotificationsProvider>
      <Box className="flex-1 bg-background">
        {/* Navbar scura (la cliente è chiara, sky): chi la vede capisce subito di essere nell'area
            di gestione. Testo chiaro della status bar per restare leggibile sopra lo sfondo scuro;
            ClienteNavbar rimette quello scuro quando si torna all'Area Cliente. */}
        <StatusBar style="light" />
        {/* `View` e non `Box`: sul web `Box` è un <div> semplice e ignora `onLayout`. */}
        <View
          onLayout={(e) => setAltezzaNavbar(e.nativeEvent.layout.height)}
          style={{
            paddingTop: insets.top,
            backgroundColor: NAVBAR_BG,
            borderBottomWidth: 1,
            borderBottomColor: NAVBAR_BORDER,
          }}
        >
          <HStack className="mx-auto w-full max-w-6xl items-center justify-between px-4 py-3 md:px-8">
            <Pressable
              className="min-h-11 flex-row items-center gap-2"
              onPress={() => setIsAccountMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Apri profilo account"
            >
              {/* Fondo chiaro: il logo è nero su trasparente, invisibile sulla navbar scura. Logo a
                  36px su disco da 40: a misura piena il bordo tondo tagliava l'anello esterno. */}
              <Box
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: NAVBAR_TESTO }}
              >
                <Image
                  source={logo}
                  style={{ width: 36, height: 36 }}
                  resizeMode="contain"
                  accessibilityLabel="Logo Le Gole"
                />
              </Box>
              <VStack>
                <Heading size="md" className="leading-tight" style={{ color: NAVBAR_TESTO }}>
                  Le Gole
                </Heading>
                <Text
                  size="2xs"
                  className="font-bold uppercase tracking-widest"
                  style={{ color: ETICHETTA_AREA }}
                >
                  Area Staff
                </Text>
              </VStack>
            </Pressable>

            <HStack space="md" className="items-center">
              <Pressable
                className="min-h-11 flex-row items-center gap-1"
                onPress={() => router.push('/staff/clienti')}
                accessibilityRole="button"
                accessibilityLabel="Cerca clienti"
              >
                <Icon as={SearchIcon} size="md" color={NAVBAR_AZIONE} />
                <Text size="sm" className="font-medium md:text-base" style={{ color: NAVBAR_AZIONE }}>
                  Cerca
                </Text>
              </Pressable>
              <NotificationsBell iconColor={NAVBAR_TESTO} badgeBorderColor={NAVBAR_BG} />
            </HStack>
          </HStack>
        </View>

        <NotificationsBanner />

        {/* Nessun contenitore centrato attorno a `<Slot />`: lo scroll deve occupare tutta la
            larghezza, così su schermi grandi la barra di scorrimento sta sul bordo della finestra e
            non a metà pagina. Il limite `max-w-6xl` (1152px, sufficiente perché la mappa piscina
            affianchi la propria colonna laterale) sta nel `contentContainerClassName` di ogni
            ScrollView: `mx-auto w-full max-w-6xl`. Stesso schema dell'Area Cliente. */}
        <Box className="w-full flex-1">
          <Slot />
        </Box>

        <AccountMenu
          isOpen={isAccountMenuOpen}
          onClose={() => setIsAccountMenuOpen(false)}
          user={user}
          onLogout={() => void handleLogout()}
          ancoraggioTop={altezzaNavbar}
        />
      </Box>
    </StaffNotificationsProvider>
  );
}
