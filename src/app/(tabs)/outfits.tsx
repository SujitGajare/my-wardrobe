import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Title, Txt } from '../../components/ui';

// Part 2 replaces this with the "Where are you going?" screen.
export default function Outfits() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#cbbdf7', paddingTop: top, justifyContent: 'center', paddingHorizontal: 32, gap: 14 }}>
      <Title size={38}>Your outfits come here next</Title>
      <Txt style={{ marginBottom: 6 }}>This test version builds your wardrobe. The next one says what to wear for each occasion, from the pieces you add now.</Txt>
      <Button title="Add more clothes" onPress={() => router.push('/add')} />
    </View>
  );
}
