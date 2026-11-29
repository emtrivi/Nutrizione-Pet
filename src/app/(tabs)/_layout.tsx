import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { colors, headingFont } from '../../ui/theme';

type TabKey = 'cani' | 'ricette' | 'diario' | 'dispensa' | 'catalogo' | 'altro';

// Icone arrotondate della stessa famiglia: a linea a scheda chiusa, piene con un fondino a scheda aperta.
const ICONS: Record<TabKey, [string, string]> = {
  cani: ['paw-outline', 'paw'],
  ricette: ['restaurant-outline', 'restaurant'],
  diario: ['calendar-outline', 'calendar'],
  dispensa: ['file-tray-stacked-outline', 'file-tray-stacked'],
  catalogo: ['book-outline', 'book'],
  altro: ['settings-outline', 'settings'],
};

// La barra riserva a ogni icona uno spazio di 31 × 28 punti (iPhone). L'icona deve avere tutto lo spazio:
// con margini attorno (0.10.1) sul telefono restavano 3 punti e il disegno appariva tagliato.
// Il fondino della scheda aperta è uno sfondo dietro l'icona (posizione assoluta), che non le toglie spazio.
const TAB_ICON_SIZE = 23;

const icon = (key: TabKey) =>
  function TabIcon({ focused, color: tint }: { focused: boolean; color: unknown }) {
    const color = typeof tint === 'string' ? tint : colors.primary;
    const [off, on] = ICONS[key];
    return (
      <View style={{ width: TAB_ICON_SIZE, height: TAB_ICON_SIZE, alignItems: 'center', justifyContent: 'center' }}>
        {focused ? (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: -4, bottom: -2, left: -15, right: -15, borderRadius: 999, backgroundColor: colors.primarySoft }}
          />
        ) : null}
        <Ionicons name={(focused ? on : off) as never} size={TAB_ICON_SIZE} color={color} />
      </View>
    );
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.header, shadowOpacity: 0, elevation: 0, borderBottomWidth: 0 },
        headerTitleStyle: { color: colors.text, fontFamily: headingFont, fontSize: 20 },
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
