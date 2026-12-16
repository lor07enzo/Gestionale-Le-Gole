import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Heading } from '@/components/ui/heading';
import { ArrowRightIcon, DownloadIcon, Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import { getVersioneApp } from '../../services/servizi';
import { richiedeAggiornamento } from '../../utils/versione';

// Nero su trasparente, ritagliato sul cerchio: più piccolo del disco, così l'anello esterno non
// viene tagliato dal bordo tondo.
const logo = require('../../../assets/logo-le-gole-tondo.png');

const VERSIONE_INSTALLATA = Constants.expoConfig?.version ?? '0.0.0';

// Colori letterali e non classi: bg-background/bg-card non sono affidabili su nativo (sezione 4).
// Stesso blu dell'animazione d'ingresso, per continuità con l'apertura dell'app.
const SFONDO = '#0c4a6e'; // sky-900
const CARD = '#ffffff';
const PANNELLO = '#f0f9ff'; // sky-50
const CERCHI = '#bae6fd'; // sky-200
const ETICHETTA_SFONDO = '#e0f2fe'; // sky-100
const ETICHETTA_TESTO = '#0369a1'; // sky-700
const TESTO = '#0f172a'; // slate-900
const TESTO_SECONDARIO = '#475569'; // slate-600
const VECCHIA_SFONDO = '#f1f5f9'; // slate-100
const NUOVA_SFONDO = '#ecfdf5'; // emerald-50
const NUOVA_BORDO = '#a7f3d0'; // emerald-200
const NUOVA_TESTO = '#047857'; // emerald-700
const AZIONE = '#0284c7'; // sky-600
const AZIONE_PREMUTA = '#0369a1'; // sky-700

const BREAKPOINT_MD = 768;

type Blocco = { versioneMinima: string; url: string };

// Disco con il logo e cerchi concentrici decorativi, nel pannello azzurro della scheda.
function PannelloLogo({ largo }: Readonly<{ largo: boolean }>) {
  return (
    <View style={[stili.pannello, largo ? stili.pannelloLargo : stili.pannelloStretto]}>
      {[260, 200, 140].map((lato) => (
        <View key={lato} style={[stili.cerchio, { width: lato, height: lato, borderRadius: lato / 2 }]} />
      ))}
      <View style={stili.disco}>
        <Image source={logo} style={stili.logo} resizeMode="contain" accessibilityLabel="Logo Le Gole" />
      </View>
    </View>
  );
}

function ChipVersione({ etichetta, versione, nuova }: Readonly<{ etichetta: string; versione: string; nuova: boolean }>) {
  return (
    <View
      style={[
        stili.chip,
        nuova ? { backgroundColor: NUOVA_SFONDO, borderColor: NUOVA_BORDO } : { backgroundColor: VECCHIA_SFONDO },
      ]}
    >
      <Text size="2xs" style={{ fontSize: 11, lineHeight: 14, color: nuova ? NUOVA_TESTO : TESTO_SECONDARIO }}>
        {etichetta}
      </Text>
      <Text
        size="2xs"
        maxFontSizeMultiplier={1.3}
        style={{ fontSize: 17, lineHeight: 22, fontWeight: '700', color: nuova ? NUOVA_TESTO : TESTO }}
      >
        {versione}
      </Text>
    </View>
  );
}

// Schermata bloccante "aggiorna l'app": controllata all'avvio e a ogni ritorno in primo piano.
// Solo app native (sul web Netlify serve sempre l'ultima build). Non blocca mai se la richiesta
// fallisce o se manca il link allo store della piattaforma: meglio un'app vecchia che inutilizzabile.
export function AggiornamentoObbligatorio() {
  const [blocco, setBlocco] = useState<Blocco | null>(null);

  const controlla = useCallback(async () => {
    try {
      const dati = await getVersioneApp();
      const url = Platform.OS === 'ios' ? dati.url_ios : dati.url_android;
      setBlocco(
        url && richiedeAggiornamento(VERSIONE_INSTALLATA, dati.versione_minima)
          ? { versioneMinima: dati.versione_minima, url }
          : null
      );
    } catch {
      // Rete assente o backend irraggiungibile: si lascia lo stato com'è.
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void controlla();
    const sottoscrizione = AppState.addEventListener('change', (stato) => {
      if (stato === 'active') void controlla();
    });
    return () => sottoscrizione.remove();
  }, [controlla]);

  if (!blocco) return null;

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Il tasto indietro di Android non deve chiudere la schermata.
      onRequestClose={() => {}}
    >
      <StatusBar style="light" />
      <SchermataAggiornamento
        versioneInstallata={VERSIONE_INSTALLATA}
        versioneMinima={blocco.versioneMinima}
        url={blocco.url}
      />
    </Modal>
  );
}

// Solo la grafica, separata dal controllo della versione: così si può mostrare anche fuori dal
// Modal (es. un'anteprima sul web, dove il controllo non parte mai).
export function SchermataAggiornamento({
  versioneInstallata,
  versioneMinima,
  url,
}: Readonly<{ versioneInstallata: string; versioneMinima: string; url: string }>) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const largo = width >= BREAKPOINT_MD;
  const nomeStore = Platform.OS === 'ios' ? "dall'App Store" : 'da Google Play';
  // Telefono: scheda in colonna larga al massimo 440. Da 768: pannello logo a sinistra e testo a
  // destra, scheda fino a 760 (sempre con 24 di margine per lato).
  const larghezzaScheda = Math.min(largo ? 760 : 440, width - 48);

  // ScrollView: in orizzontale su telefono la scheda può superare l'altezza dello schermo.
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: SFONDO }}
      contentContainerStyle={[
        stili.scorrimento,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={[stili.scheda, { width: larghezzaScheda, flexDirection: largo ? 'row' : 'column' }]}>
        <PannelloLogo largo={largo} />

        <View style={[stili.contenuto, largo ? stili.contenutoLargo : null]}>
          <View style={stili.etichetta}>
            <Text
              size="2xs"
              allowFontScaling={false}
              style={{ fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 1.5, color: ETICHETTA_TESTO }}
            >
              NUOVA VERSIONE DISPONIBILE
            </Text>
          </View>

          <Heading size={largo ? '2xl' : 'xl'} style={{ color: TESTO }}>
            Aggiornamento richiesto
          </Heading>
          <Text size="md" style={{ color: TESTO_SECONDARIO }}>
            Abbiamo pubblicato una nuova versione di Le Gole. Per continuare a prenotare e usare
            l'app, aggiornala {nomeStore}.
          </Text>

          <View style={stili.versioni}>
            <ChipVersione etichetta="Installata" versione={versioneInstallata} nuova={false} />
            <Icon as={ArrowRightIcon} size="md" color={TESTO_SECONDARIO} />
            <ChipVersione etichetta="Nuova" versione={versioneMinima} nuova />
          </View>

          <Pressable
            onPress={() => void Linking.openURL(url)}
            accessibilityRole="button"
            accessibilityLabel={`Aggiorna ${nomeStore}`}
            style={({ pressed }) => [stili.pulsante, { backgroundColor: pressed ? AZIONE_PREMUTA : AZIONE }]}
          >
            <Icon as={DownloadIcon} size="md" color="#ffffff" />
            <Text size="md" style={{ color: '#ffffff', fontWeight: '700' }}>
              Aggiorna {nomeStore}
            </Text>
          </Pressable>

          <Text size="xs" style={{ color: TESTO_SECONDARIO, textAlign: largo ? 'left' : 'center' }}>
            L'aggiornamento è gratuito e richiede pochi istanti.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const stili = StyleSheet.create({
  scorrimento: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  scheda: {
    backgroundColor: CARD,
    borderRadius: 28,
    // Taglia il pannello azzurro e i suoi cerchi sugli angoli arrotondati.
    overflow: 'hidden',
    boxShadow: '0px 24px 48px rgba(0, 0, 0, 0.3)',
  },
  pannello: {
    backgroundColor: PANNELLO,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pannelloStretto: {
    height: 190,
  },
  pannelloLargo: {
    width: 280,
    minHeight: 340,
  },
  cerchio: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: CERCHI,
  },
  disco: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 8px 20px rgba(12, 74, 110, 0.18)',
  },
  logo: {
    width: 92,
    height: 92,
  },
  contenuto: {
    padding: 24,
    gap: 14,
  },
  contenutoLargo: {
    flex: 1,
    padding: 36,
    gap: 16,
    justifyContent: 'center',
  },
  etichetta: {
    alignSelf: 'flex-start',
    backgroundColor: ETICHETTA_SFONDO,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  versioni: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  chip: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pulsante: {
    minHeight: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 4,
  },
});
