import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import { Text, View } from 'react-native';
import { colors, headingFont, tabIconSet } from '../../ui/theme';

type TabKey = 'cani' | 'ricette' | 'diario' | 'dispensa' | 'catalogo' | 'altro';

const EMOJI: Record<TabKey, string> = { cani: '🐕', ricette: '🍲', diario: '📅', dispensa: '🥫', catalogo: '📚', altro: '⚙️' };
// Versione A: icone a linea, piene quando la scheda è aperta (stessa famiglia per tutte).
const LINEA: Record<TabKey, [string, string]> = {
  cani: ['paw-outline', 'paw'],
  ricette: ['pot-steam-outline', 'pot-steam'],
  diario: ['calendar-month-outline', 'calendar-month'],
  dispensa: ['fridge-outline', 'fridge'],
  catalogo: ['book-open-page-variant-outline', 'book-open-page-variant'],
  altro: ['cog-outline', 'cog'],
};
// Versione B: icone arrotondate, piene con un fondino quando la scheda è aperta.
const PIENE: Record<TabKey, [string, string]> = {
  cani: ['paw-outline', 'paw'],
  ricette: ['restaurant-outline', 'restaurant'],
  diario: ['calendar-outline', 'calendar'],
  dispensa: ['file-tray-stacked-outline', 'file-tray-stacked'],
  catalogo: ['book-outline', 'book'],
  altro: ['settings-outline', 'settings'],
};

const icon = (key: TabKey) =>
  function TabIcon({ focused, color: tint }: { focused: boolean; color: unknown }) {
    const color = typeof tint === 'string' ? tint : colors.primary;
    if (tabIconSet === 'linea') {
      const [off, on] = LINEA[key];
      return <MaterialCommunityIcons name={(focused ? on : off) as never} size={26} color={color} />;
    }
    if (tabIconSet === 'piene') {
      const [off, on] = PIENE[key];
      return (
        <View style={{ backgroundColor: focused ? colors.primarySoft : 'transparent', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 3 }}>
          <Ionicons name={(focused ? on : off) as never} size={23} color={color} />
        </View>
      );
    }
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{EMOJI[key]}</Text>;
  };

const modern = tabIconSet !== 'emoji';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: modern ? colors.muted : undefined,
        tabBarLabelStyle: modern ? { fontSize: 11, fontWeight: '600' } : undefined,
        tabBarStyle: modern ? { backgroundColor: colors.card, borderTopColor: colors.border } : undefined,
        headerStyle: modern ? { backgroundColor: colors.header, shadowOpacity: 0, elevation: 0, borderBottomWidth: 0 } : undefined,
        headerTitleStyle: headingFont ? { color: colors.text, fontFamily: headingFont, fontSize: 20 } : modern ? { color: colors.text, fontSize: 19, fontWeight: '700' } : { color: colors.text },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Cani', tabBarIcon: icon('cani') }} />
      <Tabs.Screen name="ricette" options={{ title: 'Ricette', tabBarIcon: icon('ricette') }} />
      <Tabs.Screen name="diario" options={{ title: 'Diario', tabBarIcon: icon('diario') }} />
      <Tabs.Screen name="dispensa" options={{ title: 'Dispensa', tabBarIcon: icon('dispensa') }} />
      <Tabs.Screen name="catalogo" options={{ title: 'Catalogo', tabBarIcon: icon('catalogo') }} />
      <Tabs.Screen name="altro" options={{ title: 'Altro', tabBarIcon: icon('altro') }} />
    </Tabs>
  );
}
