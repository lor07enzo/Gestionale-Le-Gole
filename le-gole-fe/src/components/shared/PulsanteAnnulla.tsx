import { Button, ButtonText } from '@/components/ui/button';

/**
 * "Annulla" secondario dei form staff dentro `FoglioAdattivo`, accanto al pulsante principale.
 * Colori letterali: lo stile `link` (solo testo, colore da variabile CSS) nella finestra crema
 * risultava una scritta sospesa, e `outline` di default prende lo sfondo dal tema.
 */
export function PulsanteAnnulla({
  onPress,
  label = 'Annulla',
  disabled = false,
}: Readonly<{ onPress: () => void; label?: string; disabled?: boolean }>) {
  return (
    <Button
      variant="outline"
      className="md:min-w-32"
      style={{ backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#7dd3fc' }}
      onPress={onPress}
      disabled={disabled}
      isDisabled={disabled}
    >
      <ButtonText style={{ color: '#0c4a6e' }}>{label}</ButtonText>
    </Button>
  );
}
