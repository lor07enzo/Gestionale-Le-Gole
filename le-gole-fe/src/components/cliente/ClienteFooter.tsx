import { Image, Linking, Pressable } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { Box } from '@/components/ui/box';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { Icon, MailIcon, MapPinIcon, MessageCircleIcon, PhoneIcon } from '@/components/ui/icon';
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from './SocialIcons';
import { ScaricaAppSection } from './ScaricaAppSection';

// Variante bianca: l'unica leggibile sul footer scuro.
const logo = require('../../../assets/logo-le-gole-bianco.png');

const CONTATTI = {
  telefono: '+39 333 452 8903',
  telefonoHref: 'tel:+393334528903',
  email: 'osterialegole@icloud.com',
  emailHref: 'mailto:osterialegole@icloud.com',
  // Stesso indirizzo di TITOLARE.indirizzo in app/privacy.tsx, duplicato: quella è una route, non un modulo di dominio.
  indirizzo: 'Via Salaria SS4 km 98,865 snc, 02013 Antrodoco (RI)',
};

// Link universale Google Maps, nessuna API key richiesta.
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTATTI.indirizzo)}`;

// Contatto tecnico per bug/feedback sul sito, distinto da CONTATTI.email (la casella del ristorante).
const ASSISTENZA = {
  email: 'seniority55@outlook.it',
  emailHref: 'mailto:seniority55@outlook.it',
};

const SOCIAL_LINKS = [
  { key: 'instagram', label: 'Instagram', Icon: InstagramIcon, url: 'https://instagram.com/osteria_legole' },
  { key: 'facebook', label: 'Facebook', Icon: FacebookIcon, url: 'https://www.facebook.com/profile.php?id=61574780293568' },
  { key: 'whatsapp', label: 'WhatsApp', Icon: WhatsAppIcon, url: 'https://wa.me/393334528903' },
];

function openLink(url: string) {
  Linking.openURL(url).catch(() => {});
}

/**
 * Le righe "icona + testo" di questo footer passano il vincolo di larghezza via `style` inline,
 * non via className.
 *
 * Su nativo il default RN di `flexShrink` è 0: un `Text` in una riga senza un vincolo esplicito
 * tiene la propria larghezza naturale, sfora a destra e viene tagliato dal `borderRadius` del
 * riquadro che lo contiene (clipping implicito su Android) invece di andare a capo — da cui
 * "Assistenza e feedback" reso come "Assistenza e", segnalato su Android e mai riproducibile sul
 * web. Un primo tentativo con le sole classi (`flex-1` + `items-start`) non ha risolto: le classi
 * flex di NativeWind v5 (alpha) si sono già dimostrate non sempre risolte su nativo, stesso
 * genere di inaffidabilità già documentata per `bg-background`, `text-2xs` e `borderStyle` —
 * quindi stesso rimedio già adottato altrove nel progetto, il valore passa da `style` inline.
 *
 * `flexWrap` sulla riga è la rete di sicurezza: se per qualunque motivo il testo restasse più
 * largo dello spazio disponibile, scende su una seconda riga invece di essere tagliato.
 */
const ROW_STACK: ViewStyle = { flexWrap: 'wrap' };
const ROW_TEXT: TextStyle = { flex: 1, flexShrink: 1 };

function FooterColumnLabel({ children }: Readonly<{ children: string }>) {
  return (
    <Text size="2xs" className="font-semibold uppercase tracking-widest text-amber-200/50">
      {children}
    </Text>
  );
}

export function ClienteFooter() {
  const anno = new Date().getFullYear();
  // `mt-auto`: insieme a `grow` sul contenitore dello ScrollView e sul primo VStack della pagina,
  // spinge il footer in fondo allo schermo quando il contenuto sopra è corto.

  return (
    <Box className="-mb-6 mt-auto bg-[#332a18] p-6 md:-mb-10 md:p-8 native:-mx-4 web:relative web:left-1/2 web:w-screen web:-translate-x-1/2">
      <VStack space="lg" className="w-full">
        <VStack space="lg" className="w-full md:flex-row md:items-start md:justify-between">
          <VStack space="xs" className="md:max-w-[40%]">
            <HStack space="sm" className="items-center">
              <Image
                source={logo}
                style={{ width: 28, height: 28 }}
                resizeMode="contain"
                accessibilityLabel="Logo Le Gole"
              />
              <Heading size="sm" className="text-amber-50">
                Le Gole
              </Heading>
            </HStack>
            <Text size="xs" className="text-amber-200/60">
              Piscina, ristorante, asporto e padel: la tua pausa relax, tutta in un unico posto.
            </Text>
          </VStack>

          <VStack space="xs">
            <FooterColumnLabel>Contatti</FooterColumnLabel>
            <Pressable
              onPress={() => openLink(CONTATTI.telefonoHref)}
              accessibilityRole="link"
              accessibilityLabel={`Chiama ${CONTATTI.telefono}`}
            >
              <HStack space="sm" className="items-start" style={ROW_STACK}>
                <Icon as={PhoneIcon} size="sm" className="mt-0.5 shrink-0 text-amber-200/70" />
                <Text size="sm" className="text-amber-100/90" style={ROW_TEXT}>
                  {CONTATTI.telefono}
                </Text>
              </HStack>
            </Pressable>
            <Pressable
              onPress={() => openLink(CONTATTI.emailHref)}
              accessibilityRole="link"
              accessibilityLabel={`Scrivi a ${CONTATTI.email}`}
            >
              <HStack space="sm" className="items-start" style={ROW_STACK}>
                <Icon as={MailIcon} size="sm" className="mt-0.5 shrink-0 text-amber-200/70" />
                <Text size="sm" className="text-amber-100/90" style={ROW_TEXT}>
                  {CONTATTI.email}
                </Text>
              </HStack>
            </Pressable>
            <Pressable
              onPress={() => openLink(MAPS_URL)}
              accessibilityRole="link"
              accessibilityLabel={`Apri l'indirizzo ${CONTATTI.indirizzo} su Google Maps`}
            >
              <HStack space="sm" className="items-start" style={ROW_STACK}>
                <Icon as={MapPinIcon} size="sm" className="mt-0.5 shrink-0 text-amber-200/70" />
                <Text size="sm" className="text-amber-100/90" style={ROW_TEXT}>
                  {CONTATTI.indirizzo}
                </Text>
              </HStack>
            </Pressable>
          </VStack>

          <VStack space="xs">
            <FooterColumnLabel>Social</FooterColumnLabel>
            <HStack space="sm" className="items-center">
              {SOCIAL_LINKS.map(({ key, label, Icon: SocialIcon, url }) => (
                <Pressable
                  key={key}
                  onPress={() => openLink(url)}
                  accessibilityRole="link"
                  accessibilityLabel={label}
                  className="h-10 w-10 items-center justify-center rounded-full bg-white/10"
                >
                  <SocialIcon size={18} color="#fff" />
                </Pressable>
              ))}
            </HStack>
          </VStack>
        </VStack>

        <Box className="h-px w-full bg-white/10" />

        {/* Solo web e solo se il backend ha almeno un link store: altrimenti non rende nulla. */}
        <ScaricaAppSection />

        {/* Sezione dedicata a bug/feedback, distinta dalla colonna "Contatti" sopra. */}
        <Box className="w-full rounded-xl border border-white/10 bg-white/5 p-4">
          <VStack space="xs">
            {/* La riga che veniva tagliata su Android: vincolo di larghezza da `style` inline,
                mai dalle sole classi — vedi ROW_STACK/ROW_TEXT sopra. */}
            <HStack space="xs" className="items-start" style={ROW_STACK}>
              <Icon as={MessageCircleIcon} size="sm" className="mt-0.5 shrink-0 text-amber-200/70" />
              <Text size="sm" className="font-semibold text-amber-50" style={ROW_TEXT}>
                Assistenza e feedback
              </Text>
            </HStack>
            <Text size="xs" className="text-amber-200/60">
              Il sito è ancora in fase di sviluppo e test: se riscontri un malfunzionamento o hai
              un suggerimento per migliorarlo, scrivici direttamente.
            </Text>
            <Pressable
              onPress={() => openLink(ASSISTENZA.emailHref)}
              accessibilityRole="link"
              accessibilityLabel={`Scrivi a ${ASSISTENZA.email} per assistenza o feedback`}
            >
              {/* Stessa protezione: l'email è lunga abbastanza da rischiare lo stesso taglio. */}
              <HStack space="sm" className="items-start" style={ROW_STACK}>
                <Icon as={MailIcon} size="sm" className="mt-0.5 shrink-0 text-amber-200/70" />
                <Text size="sm" className="font-semibold text-amber-100 underline" style={ROW_TEXT}>
                  {ASSISTENZA.email}
                </Text>
              </HStack>
            </Pressable>
          </VStack>
        </Box>

        <Box className="h-px w-full bg-white/10" />

        <HStack space="sm" className="items-center justify-between flex-wrap">
          <Text size="2xs" className="text-amber-200/50">
            © {anno} Le Gole
          </Text>
          <HStack space="sm" className="items-center flex-wrap">
            <Pressable onPress={() => router.push('/privacy')} accessibilityRole="link">
              <Text size="2xs" className="text-amber-200/50 underline">
                Privacy e Cookie
              </Text>
            </Pressable>
            {/* Cast as Href: la rotta è nuova e i tipi generati da Expo Router
                (.expo/types/router.d.ts) non la conoscono finché Metro non li rigenera. */}
            <Pressable
              onPress={() => router.push('/eliminazione-dati' as Href)}
              accessibilityRole="link"
            >
              <Text size="2xs" className="text-amber-200/50 underline">
                Eliminazione dati
              </Text>
            </Pressable>
          </HStack>
        </HStack>
      </VStack>
    </Box>
  );
}
