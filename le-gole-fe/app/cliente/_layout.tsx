import { useEffect, useState } from 'react';
import { Slot } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconProps } from 'react-native-paper/lib/typescript/components/MaterialCommunityIcon';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';
import { ClienteNavbar } from '../../src/components/cliente/ClienteNavbar';

type PaperModule = typeof import('react-native-paper');

// Guardrail esplicito: col caricamento dinamico sotto, il modulo può montare/smontare più volte
// per sessione (navigazione avanti/indietro), quindi registerTranslation va protetta qui.
let translationRegistered = false;

// Definita fuori dal componente (non inline nella prop `settings`): altrimenti verrebbe
// ricreata ad ogni render di ClienteLayout, invalidando inutilmente il context di PaperProvider.
function renderPaperIcon(props: IconProps) {
  return <MaterialCommunityIcons {...props} />;
}

// Caricate dinamicamente: un bug noto di Metro può rendere `undefined` FlatList con un import
// statico, facendo crashare l'intera app invece che solo /cliente/*.
export default function ClienteLayout() {
  const [Paper, setPaper] = useState<PaperModule | null>(null);
  // Spazio della status bar/notch solo per lo spinner di caricamento: a pagina caricata lo riserva
  // `ClienteNavbar`, condivisa da ogni pagina cliente (come l'header di app/staff/_layout.tsx).
  // Il root layout monta già un `SafeAreaProvider` a monte, quindi l'hook risolve anche qui.
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let cancelled = false;
    void Promise.all([import('react-native-paper'), import('react-native-paper-dates')]).then(
      ([paperModule, paperDatesModule]) => {
        if (!translationRegistered) {
          paperDatesModule.registerTranslation('it', paperDatesModule.it);
          translationRegistered = true;
        }
        if (!cancelled) setPaper(paperModule);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaProvider>
      {Paper ? (
        <Paper.PaperProvider
          theme={{
            ...Paper.MD3LightTheme,
            // Accento sky-600 (coerente con l'Area Cliente) al posto del viola di default MD3.
            colors: { ...Paper.MD3LightTheme.colors, primary: '#0284c7' },
          }}
          settings={{ icon: renderPaperIcon }}
        >
          {/* Nessun contenitore centrato qui: lo scroll deve occupare tutta la larghezza, così su
              schermi grandi la barra di scorrimento sta sul bordo della finestra e non a metà
              pagina (con un `max-w-5xl` attorno a `<Slot />` lo ScrollView di ogni pagina era
              largo 1024px e la barra compariva a destra del contenuto). Il limite di larghezza
              sta nel contenuto di ogni ScrollView: `mx-auto w-full max-w-5xl` nel
              `contentContainerClassName`. 1024px e non i 1152 dello staff: qui il contenuto è
              più editoriale (hero, avvisi, form) e regge peggio righe molto lunghe. */}
          <Box className="flex-1 bg-background">
            {/* La navbar riserva da sé lo spazio della status bar/notch (insets.top), così il suo
                sfondo si estende fin sotto la status bar come quello dell'header staff. */}
            <ClienteNavbar />
            <Slot />
          </Box>
        </Paper.PaperProvider>
      ) : (
        <Box
          className="flex-1 items-center justify-center bg-background"
          style={{ paddingTop: insets.top }}
        >
          <Spinner size="large" />
        </Box>
      )}
    </SafeAreaProvider>
  );
}
