// Deve restare il primissimo import del file (requisito di react-native-gesture-handler,
// necessario perché i suoi moduli nativi si inizializzino nell'ordine corretto): introdotto
// (2026-09-13) per sostituire il PanResponder legacy nel drag dei marker della mappa piscina
// staff, rotto su Expo Go/Fabric nonostante più fix mirati (sezione 5 di CLAUDE.md).

import '../global.css';
import { useEffect } from 'react';
import { Href, Stack, router } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AggiornamentoObbligatorio } from '../src/components/shared/AggiornamentoObbligatorio';
import { AreaSicura } from '../src/components/shared/AreaSicura';
import { IntroAnimata } from '../src/components/shared/IntroAnimata';
import { AuthProvider } from '../src/context/AuthContext';
import { ascoltaTapNotifica, configuraNotificheInPrimoPiano } from '../src/utils/push';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import '@/global.css';

export default function RootLayout() {
  // Qui e non nel layout staff: una notifica toccata ad app chiusa deve poter aprire la schermata
  // giusta anche quando quel layout non è ancora montato (sezione 11 di CLAUDE.md).
  useEffect(() => {
    configuraNotificheInPrimoPiano();
    return ascoltaTapNotifica((percorso) => router.push(percorso as Href));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <GluestackUIProvider mode="light">
          <AreaSicura>
            <AuthProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </AuthProvider>
          </AreaSicura>
          {/* Sopra l'app (che intanto si monta e carica i dati), sotto l'aggiornamento obbligatorio. */}
          <IntroAnimata />
          <AggiornamentoObbligatorio />
        </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
