import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '@/components/ui/text';

// Animazione d'ingresso all'apertura dell'app o del sito, mentre sotto l'app si monta e carica i
// dati (~3 s): il logo entra con una molla, tre onde si allargano come sull'acqua, compaiono sottotitolo
// e barra di caricamento, poi lo schermo sale come un sipario. Una volta per sessione (sul web
// anche dopo un ricaricamento della scheda); saltata se il sistema chiede di ridurre il movimento.

const logo = require('../../../assets/logo-le-gole-tondo.png');

// Colori letterali (invariante 6).
const SFONDO = '#0c4a6e'; // sky-900
const ONDA = '#7dd3fc'; // sky-300
const TESTO = '#e0f2fe'; // sky-100
const BARRA_FONDO = 'rgba(255,255,255,0.18)';
const BARRA = '#7dd3fc'; // sky-300

const LATO_CERCHIO = 156;
const LATO_LOGO = 132; // più piccolo del cerchio: l'anello esterno del PNG non va tagliato
const LARGHEZZA_BARRA = 132;

// Tempi in millisecondi.
const DURATA_COMPARSA_LOGO = 450;
const INIZIO_ONDE = 300;
const PAUSA_TRA_ONDE = 450;
const DURATA_ONDA = 1600;
const RITARDO_SOTTOTITOLO = 600;
const DURATA_SOTTOTITOLO = 650;
const RITARDO_BARRA = 800;
const DURATA_BARRA = 1300;
const INIZIO_USCITA = 2300; // la barra finisce a 2100: breve pausa a barra piena
const DURATA_USCITA = 700;

const CHIAVE_SESSIONE = 'legole.introMostrata';
let mostrataInQuestaSessione = false;

function giaMostrata(): boolean {
  if (mostrataInQuestaSessione) return true;
  if (Platform.OS !== 'web') return false;
  try {
    return globalThis.sessionStorage?.getItem(CHIAVE_SESSIONE) === '1';
  } catch {
    return false;
  }
}

function segnaMostrata() {
  mostrataInQuestaSessione = true;
  if (Platform.OS !== 'web') return;
  try {
    globalThis.sessionStorage?.setItem(CHIAVE_SESSIONE, '1');
  } catch {
    // sessionStorage non disponibile (es. navigazione privata restrittiva): conta solo il flag.
  }
}

// Anello che parte dal bordo del logo, si allarga e svanisce.
function Onda({ ritardo }: Readonly<{ ritardo: number }>) {
  const progresso = useSharedValue(0);

  useEffect(() => {
    progresso.value = withDelay(
      ritardo,
      withTiming(1, { duration: DURATA_ONDA, easing: Easing.out(Easing.cubic) })
    );
  }, [progresso, ritardo]);

  const stile = useAnimatedStyle(() => ({
    opacity: interpolate(progresso.value, [0, 0.1, 1], [0, 0.6, 0]),
    transform: [{ scale: interpolate(progresso.value, [0, 1], [1, 2.3]) }],
  }));

  return <Animated.View style={[stili.onda, stile]} />;
}

export function IntroAnimata() {
  const riduciMovimento = useReducedMotion();
  const { height } = useWindowDimensions();
  const [visibile, setVisibile] = useState(() => !riduciMovimento && !giaMostrata());
  const [inUscita, setInUscita] = useState(false);

  const ingresso = useSharedValue(0); // molla del logo: può superare 1 (rimbalzo)
  const comparsa = useSharedValue(0); // opacità del logo
  const sottotitolo = useSharedValue(0);
  const barra = useSharedValue(0);
  const uscita = useSharedValue(0);

  useEffect(() => {
    if (!visibile) return;
    segnaMostrata();

    const morbida = Easing.out(Easing.cubic);
    comparsa.value = withTiming(1, { duration: DURATA_COMPARSA_LOGO });
    ingresso.value = withSpring(1, { damping: 12, stiffness: 90 });
    sottotitolo.value = withDelay(
      RITARDO_SOTTOTITOLO,
      withTiming(1, { duration: DURATA_SOTTOTITOLO, easing: morbida })
    );
    barra.value = withDelay(
      RITARDO_BARRA,
      withTiming(1, { duration: DURATA_BARRA, easing: Easing.inOut(Easing.cubic) })
    );
    uscita.value = withDelay(
      INIZIO_USCITA,
      withTiming(1, { duration: DURATA_USCITA, easing: Easing.inOut(Easing.cubic) })
    );

    // Timer JS invece delle callback di fine animazione: niente worklet da rimandare al thread JS.
    const timerUscita = setTimeout(() => setInUscita(true), INIZIO_USCITA);
    const timerFine = setTimeout(() => setVisibile(false), INIZIO_USCITA + DURATA_USCITA + 50);
    return () => {
      clearTimeout(timerUscita);
      clearTimeout(timerFine);
    };
  }, [visibile, comparsa, ingresso, sottotitolo, barra, uscita]);

  // Sipario: sale di tutta l'altezza (con margine) scoprendo l'app sotto.
  const stileSipario = useAnimatedStyle(() => ({
    transform: [{ translateY: -uscita.value * height * 1.1 }],
  }));
  // Il contenuto svanisce nella prima metà della salita, così il sipario se ne va pulito.
  const stileContenuto = useAnimatedStyle(() => ({
    opacity: interpolate(uscita.value, [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));
  const stileLogo = useAnimatedStyle(() => ({
    opacity: comparsa.value,
    transform: [
      { scale: interpolate(ingresso.value, [0, 1], [0.5, 1]) * interpolate(uscita.value, [0, 1], [1, 0.9]) },
      { rotate: `${interpolate(ingresso.value, [0, 1], [-14, 0])}deg` },
    ],
  }));
  const stileSottotitolo = useAnimatedStyle(() => ({
    opacity: sottotitolo.value,
    transform: [{ translateY: interpolate(sottotitolo.value, [0, 1], [14, 0]) }],
  }));
  const stileBarra = useAnimatedStyle(() => ({ transform: [{ scaleX: barra.value }] }));

  if (!visibile) return null;

  return (
    <Animated.View
      // Durante l'uscita i tocchi passano già all'app sotto. `pointerEvents` nello stile: come
      // prop è deprecato su react-native-web.
      style={[stili.sipario, stileSipario, { pointerEvents: inUscita ? 'none' : 'auto' }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <StatusBar style="light" />
      <Animated.View style={[stili.contenuto, stileContenuto]}>
        <View style={stili.zonaLogo}>
          <Onda ritardo={INIZIO_ONDE} />
          <Onda ritardo={INIZIO_ONDE + PAUSA_TRA_ONDE} />
          <Onda ritardo={INIZIO_ONDE + 2 * PAUSA_TRA_ONDE} />
          <Animated.View style={[stili.cerchio, stileLogo]}>
            <Image source={logo} style={stili.logo} resizeMode="contain" />
          </Animated.View>
        </View>

        <Animated.View style={[stili.sottotitolo, stileSottotitolo]}>
          <Text
            size="2xs"
            maxFontSizeMultiplier={1.3}
            style={{ fontSize: 13, lineHeight: 18, letterSpacing: 3, fontWeight: '600', color: TESTO }}
          >
            PISCINA · ASPORTO · PADEL
          </Text>
        </Animated.View>

        <View style={stili.barraFondo}>
          <Animated.View style={[stili.barra, stileBarra]} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const stili = StyleSheet.create({
  sipario: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: SFONDO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contenuto: {
    alignItems: 'center',
  },
  zonaLogo: {
    width: LATO_CERCHIO,
    height: LATO_CERCHIO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onda: {
    position: 'absolute',
    width: LATO_CERCHIO,
    height: LATO_CERCHIO,
    borderRadius: LATO_CERCHIO / 2,
    borderWidth: 2,
    borderColor: ONDA,
  },
  cerchio: {
    width: LATO_CERCHIO,
    height: LATO_CERCHIO,
    borderRadius: LATO_CERCHIO / 2,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 12px 32px rgba(0, 0, 0, 0.35)',
  },
  logo: {
    width: LATO_LOGO,
    height: LATO_LOGO,
  },
  sottotitolo: {
    marginTop: 28,
  },
  barraFondo: {
    marginTop: 18,
    width: LARGHEZZA_BARRA,
    height: 3,
    borderRadius: 2,
    backgroundColor: BARRA_FONDO,
    overflow: 'hidden',
  },
  barra: {
    width: LARGHEZZA_BARRA,
    height: 3,
    borderRadius: 2,
    backgroundColor: BARRA,
  },
});
