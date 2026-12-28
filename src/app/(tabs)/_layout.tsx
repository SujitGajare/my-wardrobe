import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, ink, soft } from '../../components/theme';
import { Icon } from '../../components/ui';

const tab = (title: string, icon: 'wardrobe' | 'outfits' | 'me') => ({ title, tabBarIcon: ({ color }: { color: any }) => <Icon name={icon} color={color} size={23} /> });

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: ink, tabBarInactiveTintColor: soft, tabBarLabelStyle: { fontFamily: font.bold, fontSize: 13 }, tabBarStyle: { height: 64 + bottom, paddingTop: 6, borderTopWidth: 0, elevation: 0, backgroundColor: '#ffffff' }, sceneStyle: { backgroundColor: '#ffffff' } }}>
      <Tabs.Screen name="wardrobe" options={tab('Wardrobe', 'wardrobe')} />
      <Tabs.Screen name="outfits" options={tab('Outfits', 'outfits')} />
      <Tabs.Screen name="me" options={tab('Me', 'me')} />
    </Tabs>
  );
}
