// Link agli store dell'app nativa per la sezione "Scarica l'app" del footer cliente (solo web).
// I link arrivano dal backend (/v1/versione-app/, variabili APP_STORE_URL_* su Render): uno store
// senza link non compare, così la sezione si accende da sola quando il link viene configurato.

export type ChiaveStore = 'android' | 'ios';

export type StoreApp = {
  chiave: ChiaveStore;
  /** Riga piccola sopra il nome dello store, come nei badge ufficiali. */
  invito: string;
  nome: string;
  url: string;
};

export type LinkStore = { url_android: string; url_ios: string };

type DispositivoWeb = 'ios' | 'android' | 'altro';

// iPadOS recente si presenta come "Macintosh": da lì in poi resta "altro" e vede entrambi gli
// store, che per un iPad è comunque corretto (il link App Store funziona).
export function dispositivoDaUserAgent(userAgent: string): DispositivoWeb {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'altro';
}

/**
 * Store da proporre al visitatore: da telefono solo quello del suo sistema (l'altro non gli
 * servirebbe), da computer tutti quelli che hanno un link. Lista vuota = sezione nascosta.
 */
export function storeDaMostrare(userAgent: string, link: LinkStore): StoreApp[] {
  const disponibili: StoreApp[] = [];
  if (link.url_ios.trim()) {
    disponibili.push({ chiave: 'ios', invito: 'Scarica su', nome: 'App Store', url: link.url_ios.trim() });
  }
  if (link.url_android.trim()) {
    disponibili.push({
      chiave: 'android',
      invito: 'Disponibile su',
      nome: 'Google Play',
      url: link.url_android.trim(),
    });
  }

  const dispositivo = dispositivoDaUserAgent(userAgent);
  if (dispositivo === 'altro') return disponibili;
  return disponibili.filter((store) => store.chiave === dispositivo);
}
