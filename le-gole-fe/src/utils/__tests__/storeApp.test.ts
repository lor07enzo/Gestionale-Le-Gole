import { dispositivoDaUserAgent, storeDaMostrare } from '../storeApp';

const UA_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const UA_DESKTOP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const PLAY = 'https://play.google.com/store/apps/details?id=com.osterialegole.legole';
const APPLE = 'https://apps.apple.com/it/app/le-gole/id0000000000';

describe('dispositivoDaUserAgent', () => {
  it.each([
    [UA_IPHONE, 'ios'],
    [UA_ANDROID, 'android'],
    [UA_DESKTOP, 'altro'],
    ['', 'altro'],
  ])('%s → %s', (ua, atteso) => {
    expect(dispositivoDaUserAgent(ua)).toBe(atteso);
  });
});

describe('storeDaMostrare', () => {
  const entrambi = { url_android: PLAY, url_ios: APPLE };

  it('da computer mostra tutti gli store con un link, App Store per primo', () => {
    expect(storeDaMostrare(UA_DESKTOP, entrambi).map((s) => s.chiave)).toEqual(['ios', 'android']);
  });

  it('da iPhone solo App Store, da Android solo Google Play', () => {
    expect(storeDaMostrare(UA_IPHONE, entrambi)).toEqual([
      { chiave: 'ios', invito: 'Scarica su', nome: 'App Store', url: APPLE },
    ]);
    expect(storeDaMostrare(UA_ANDROID, entrambi)).toEqual([
      { chiave: 'android', invito: 'Disponibile su', nome: 'Google Play', url: PLAY },
    ]);
  });

  it('uno store senza link non compare (anche se fatto di soli spazi)', () => {
    expect(storeDaMostrare(UA_DESKTOP, { url_android: PLAY, url_ios: '  ' }).map((s) => s.chiave)).toEqual([
      'android',
    ]);
  });

  it("da iPhone senza link App Store la lista è vuota: niente Google Play a chi non può usarlo", () => {
    expect(storeDaMostrare(UA_IPHONE, { url_android: PLAY, url_ios: '' })).toEqual([]);
  });

  it('senza nessun link la lista è vuota', () => {
    expect(storeDaMostrare(UA_DESKTOP, { url_android: '', url_ios: '' })).toEqual([]);
  });

  it('toglie gli spazi attorno ai link', () => {
    expect(storeDaMostrare(UA_ANDROID, { url_android: ` ${PLAY} `, url_ios: '' })[0].url).toBe(PLAY);
  });
});
