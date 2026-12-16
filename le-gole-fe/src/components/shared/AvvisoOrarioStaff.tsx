import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Text } from '@/components/ui/text';

// Avviso ambra non bloccante sotto un picker orario dello staff: l'orario scelto è passato (o
// pieno, per l'asporto) ma la prenotazione si può creare lo stesso.
export function AvvisoOrarioStaff({ messaggio, nota }: Readonly<{ messaggio: string; nota: string }>) {
  return (
    <HStack space="sm" className="items-start rounded-xl border border-amber-300 bg-amber-50 p-3">
      <Text size="sm">⚠️</Text>
      <VStack className="flex-1">
        <Text size="xs" className="font-semibold text-amber-900">
          {messaggio}
        </Text>
        <Text size="xs" className="text-amber-800">
          {nota}
        </Text>
      </VStack>
    </HStack>
  );
}
