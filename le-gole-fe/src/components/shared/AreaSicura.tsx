import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Riserva lo spazio dei controlli di sistema in basso e ai lati (tasti di navigazione Android a
 * schermo, home indicator iOS, notch in landscape) per l'intera app: senza, il contenuto in fondo
 * a una pagina — il footer cliente con Privacy ed Eliminazione dati — finisce sotto quei tasti e
 * non si può più toccare. Il lato alto resta ai layout `cliente` e `staff`, che già lo riservano.
 *
 * Sfondo e padding sono valori inline letterali (non classi): è un componente radice, e su nativo
 * le classi NativeWind v5 non sono sempre risolte. Sul web gli insets valgono 0, quindi non cambia
 * nulla. Va montato sotto `SafeAreaProvider`.
 */
export function AreaSicura({ children }: Readonly<{ children: ReactNode }>) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#eae0c8',
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      {children}
    </View>
  );
}
