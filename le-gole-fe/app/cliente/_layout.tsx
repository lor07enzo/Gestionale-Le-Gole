import { useEffect, useState } from 'react';
import { Slot } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconProps } from 'react-native-paper/lib/typescript/components/MaterialCommunityIcon';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';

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
  // Riserva lo spazio della status bar/notch per **ogni** pagina cliente (2026-09-13, spostato qui
  // da app/cliente/index.tsx dove era stato applicato solo alla landing — stesso principio già in
  // uso per l'header di app/staff/_layout.tsx, condiviso da tutte le pagine staff via `<Slot />`).
  // Il root layout (app/_layout.tsx) monta già un `SafeAreaProvider` a monte di questo componente,
  // quindi l'hook risolve correttamente anche se chiamato qui — nessun bisogno che sia annidato
  // sotto il `SafeAreaProvider` reso più sotto in questo stesso file (redundante ma innocuo,
  // preesistente, per il `PaperProvider`/i suoi date-picker).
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
          <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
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
