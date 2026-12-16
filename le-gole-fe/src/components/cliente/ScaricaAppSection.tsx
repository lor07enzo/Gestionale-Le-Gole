import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Pressable } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Text } from '@/components/ui/text';
import { getVersioneAppCondivisa } from '../../services/servizi';
import { storeDaMostrare, type ChiaveStore, type StoreApp } from '../../utils/storeApp';

// Badge ufficiali in italiano, così come forniti dagli store (da non modificare: colori, testi e
// proporzioni sono vincolati dalle linee guida di Apple e Google).
// - Apple: toolbox.marketingtools.apple.com, "Scarica su App Store" nero, SVG 119.66×40.
// - Google: play.google.com/intl/en_us/badges, "Disponibile su Google Play", PNG 646×250 con 29px
//   di margine trasparente sopra e sotto (badge visibile alto 192px su 250).
// Stessa altezza VISIBILE per entrambi (44px, ≥ 40px minimo Apple, bersaglio di tocco comodo): il
// PNG Google è più alto del suo margine, compensato con un margine verticale negativo, così i due
// badge risultano allineati. Solo web: lì `Image` rende l'SVG come un normale <img>.
const ALTEZZA_BADGE = 44;
const ALTEZZA_GOOGLE = ALTEZZA_BADGE / (192 / 250);

type Badge = { source: ImageSourcePropType; larghezza: number; altezza: number; margineVerticale: number };

const BADGE: Record<ChiaveStore, Badge> = {
  ios: {
    source: require('../../../assets/store/app-store-badge-it.svg'),
    larghezza: (ALTEZZA_BADGE * 119.66407) / 40,
    altezza: ALTEZZA_BADGE,
    margineVerticale: 0,
  },
  android: {
    source: require('../../../assets/store/google-play-badge-it.png'),
    larghezza: (ALTEZZA_GOOGLE * 646) / 250,
    altezza: ALTEZZA_GOOGLE,
    margineVerticale: -(ALTEZZA_GOOGLE - ALTEZZA_BADGE) / 2,
  },
};

/**
 * Sezione "Scarica l'app" del footer cliente. Solo web: dentro l'app nativa non ha senso. I link
 * arrivano dal backend (APP_STORE_URL_* su Render), quindi uno store compare appena il suo link è
 * configurato, senza un nuovo deploy del sito. Senza link, o se la richiesta fallisce, la sezione
 * non compare affatto (nessun pulsante che porti a una pagina inesistente).
 */
export function ScaricaAppSection() {
  if (Platform.OS !== 'web') return null;
  return <ScaricaAppWeb />;
}

function ScaricaAppWeb() {
  const [store, setStore] = useState<StoreApp[]>([]);

  useEffect(() => {
    let attivo = true;
    getVersioneAppCondivisa()
      .then((link) => {
        if (attivo) setStore(storeDaMostrare(globalThis.navigator?.userAgent ?? '', link));
      })
      .catch(() => {
        // Sezione accessoria: in caso di errore resta semplicemente nascosta.
      });
    return () => {
      attivo = false;
    };
  }, []);

  if (store.length === 0) return null;

  return (
    <Box className="w-full rounded-xl border border-white/10 bg-white/5 p-4">
      <VStack space="md" className="w-full md:flex-row md:items-center md:justify-between">
        <VStack space="xs" className="md:max-w-[55%]">
          <Text size="sm" className="font-semibold text-amber-50">
            Scarica l'app Le Gole
          </Text>
          <Text size="xs" className="text-amber-200/60">
            Prenota piscina, padel e asporto direttamente dal telefono e ritrova le tue prenotazioni
            in un tocco. L'app è gratuita.
          </Text>
        </VStack>
        {/* Spazio tra i badge ≥ 1/4 della loro altezza (area di rispetto delle linee guida). */}
        <HStack className="flex-wrap items-center" style={{ columnGap: 12, rowGap: 12 }}>
          {store.map((voce) => (
            <PulsanteStore key={voce.chiave} store={voce} />
          ))}
        </HStack>
      </VStack>
    </Box>
  );
}

// Badge ufficiale cliccabile verso lo store. L'etichetta per i lettori di schermo sostituisce il
// testo dell'immagine ("Scarica su App Store" / "Disponibile su Google Play").
function PulsanteStore({ store }: Readonly<{ store: StoreApp }>) {
  const badge = BADGE[store.chiave];
  return (
    <Pressable
      onPress={() => {
        Linking.openURL(store.url).catch(() => {});
      }}
      accessibilityRole="link"
      accessibilityLabel={`${store.invito} ${store.nome}: scarica l'app Le Gole`}
      className="hover:opacity-90 active:opacity-80"
      style={{ marginVertical: badge.margineVerticale }}
    >
      <Image
        source={badge.source}
        style={{ width: badge.larghezza, height: badge.altezza }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </Pressable>
  );
}
