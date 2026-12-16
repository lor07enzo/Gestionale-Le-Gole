import { senzaPropsSoloNative } from '@/components/ui/props-solo-native';

// Text/Heading gluestack sul web girano le props al DOM: quelle solo React Native vanno tolte,
// altrimenti React segnala un attributo sconosciuto (es. `maxFontSizeMultiplier` su <span>).
describe('senzaPropsSoloNative', () => {
  it('toglie le props di testo solo native e lascia le altre', () => {
    const props = {
      allowFontScaling: false,
      maxFontSizeMultiplier: 1.3,
      minimumFontScale: 0.8,
      adjustsFontSizeToFit: true,
      numberOfLines: 1,
      ellipsizeMode: 'tail',
      style: { fontSize: 13 },
      children: 'Le Gole',
      'aria-label': 'logo',
    };
    expect(senzaPropsSoloNative(props)).toEqual({
      style: { fontSize: 13 },
      children: 'Le Gole',
      'aria-label': 'logo',
    });
  });

  it('porta in pixel un lineHeight numerico (nel DOM sarebbe un moltiplicatore)', () => {
    expect(senzaPropsSoloNative({ style: { fontSize: 11, lineHeight: 14 } })).toEqual({
      style: { fontSize: 11, lineHeight: '14px' },
    });
    expect(senzaPropsSoloNative({ style: { lineHeight: '1.5' } })).toEqual({ style: { lineHeight: '1.5' } });
  });

  it('non modifica l’oggetto ricevuto', () => {
    const props = { numberOfLines: 2, children: 'x' };
    senzaPropsSoloNative(props);
    expect(props).toEqual({ numberOfLines: 2, children: 'x' });
  });
});
