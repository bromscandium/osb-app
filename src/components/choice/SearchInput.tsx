import Search from 'lucide-react-native/icons/search';
import { View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { useTheme } from '@/lib/theme';

interface Props {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

export const SearchInput = ({ value, placeholder, onChange }: Props) => {
  const theme = useTheme();

  return (
    <View className="justify-center">
      <View className="absolute left-3 z-10">
        <Search color={theme.mutedForeground} size={18} />
      </View>

      <Input
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        autoCorrect={false}
        className="pl-10"
      />
    </View>
  );
};
