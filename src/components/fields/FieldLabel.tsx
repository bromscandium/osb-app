import { Text } from '@/components/ui/Text';

export const FieldLabel = ({
  label,
  quiet,
}: {
  label: string;
  quiet: boolean;
}) => (quiet ? null : <Text variant="label">{label}</Text>);
