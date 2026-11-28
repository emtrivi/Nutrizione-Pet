import { Nunito_700Bold, Nunito_800ExtraBold, useFonts } from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DataProvider } from '../data/DataContext';
import { UpdatesProvider } from '../updates/UpdatesContext';
import { colors, headingFont, themeName } from '../ui/theme';

const modern = themeName !== 'attuale';

export default function RootLayout() {
  // Carattere dei titoli della versione B. Finché non è caricato si usa quello del telefono (niente attesa).
  useFonts(headingFont ? { Nunito_700Bold, Nunito_800ExtraBold } : {});
  return (
    <SafeAreaProvider>
      <DataProvider>
        <UpdatesProvider>
          <Stack
            screenOptions={{
              headerBackTitle: 'Indietro',
              headerTintColor: colors.primary,
              headerTitleStyle: headingFont ? { color: colors.text, fontFamily: headingFont } : { color: colors.text },
              headerStyle: modern ? { backgroundColor: colors.header } : undefined,
              headerShadowVisible: !modern,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="cane/nuovo" options={{ title: 'Nuovo cane' }} />
            <Stack.Screen name="cane/[id]/index" options={{ title: 'Cane' }} />
            <Stack.Screen name="cane/[id]/modifica" options={{ title: 'Modifica cane' }} />
            <Stack.Screen name="catalogo/[key]" options={{ title: 'Catalogo' }} />
            <Stack.Screen name="ricetta/[id]" options={{ title: 'Ricetta' }} />
            <Stack.Screen name="impostazioni" options={{ title: 'Impostazioni' }} />
            <Stack.Screen name="diario/giorno" options={{ title: 'Giorno' }} />
            <Stack.Screen name="vista/[id]" options={{ title: 'Ricetta' }} />
            <Stack.Screen name="giornata/[id]" options={{ title: 'Giornata tipo' }} />
            <Stack.Screen name="anteprima" options={{ title: 'Anteprima ingredienti' }} />
            <Stack.Screen name="spesa" options={{ title: 'Spesa e previsioni', headerBackTitle: 'Dispensa' }} />
            <Stack.Screen name="info/[topic]" options={{ presentation: 'modal', title: 'Spiegazione' }} />
          </Stack>
          <StatusBar style="dark" />
        </UpdatesProvider>
      </DataProvider>
    </SafeAreaProvider>
  );
}
