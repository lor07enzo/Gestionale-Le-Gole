import { View } from 'react-native';
import { Input, InputField, InputSlot } from '@/components/ui/input';
import { Text } from '@/components/ui/text';

type TelefonoInputProps = {
  value: string;
  onChangeText: (testo: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  className?: string;
};

// Campo telefono con un "+39" fisso a sinistra: suggerisce che il prefisso c'è già, così il
// cliente non lo riscrive. È solo un'indicazione visiva, il valore inviato è quello digitato: il
// formato unico ("+393334528903") lo decide il backend (users/telefono.py), che accetta il numero
// con o senza "+39", con o senza spazi, e lascia intatti i prefissi stranieri ("+44…", "0049…").
//
// Bordo del separatore come valore inline: le utility di bordo di NativeWind v5 non sono sempre
// risolte su nativo.
export function TelefonoInput({
  value,
  onChangeText,
  placeholder = '333 123 4567',
  onSubmitEditing,
  className,
}: Readonly<TelefonoInputProps>) {
  return (
    <Input className={className}>
      <InputSlot className="pl-3">
        <View style={{ borderRightWidth: 1, borderRightColor: '#cbd5e1', paddingRight: 8 }}>
          <Text size="sm" className="font-medium text-muted-foreground">
            +39
          </Text>
        </View>
      </InputSlot>
      <InputField
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel="Numero di telefono, prefisso +39 già incluso"
      />
    </Input>
  );
}
