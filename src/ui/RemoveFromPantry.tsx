// «Togli dalla dispensa» dall'anteprima ingredienti (29/11/2026).
// Propone le quantità del totale (modificabili), poi alla conferma registra un consumo in dispensa per ogni
// ingrediente, come se lo avessi fatto a mano da lì. Un ingrediente con meno di quanto serve non si toglie.
// Contro i doppi tocchi: la conferma ha un codice (batch) e il motore non la registra due volte; dopo la conferma
// il pulsante sparisce finché la selezione non cambia. Non scrive nel diario né nella Spesa.

import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useData } from '../data/DataContext';
import { parseDecimal } from '../data/dogForm';
import { generateId, withPantry } from '../data/personalStore';
import { lastRemovalToday, pantryAmount, removeFromPantry, type RemovalRequest, type ShoppingItem } from '../engine';
import { Button, Card, Hint, Notice, styles } from './components';
import { formatGrams, formatNumber } from './format';
import { colors } from './theme';

const plain = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
const qty = (unit: 'g' | 'capsule', n: number) => (unit === 'capsule' ? `${formatNumber(n)} ${n === 1 ? 'capsula' : 'capsule'}` : formatGrams(n));
const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function RemoveFromPantry({ items, signature }: { items: ShoppingItem[]; signature: string }) {
  const { data, update } = useData();
  const [open, setOpen] = useState(false);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [batch, setBatch] = useState<string | null>(null);
  const [done, setDone] = useState<{ signature: string; text: string; warn: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const rows = items.filter((it) => it.amount > 0);
  const last = lastRemovalToday(data.pantry, new Date());

  if (rows.length === 0) return null;

  if (done && done.signature === signature) {
    return (
      <Card title="Togli dalla dispensa">
        <Notice tone="info">{done.text}</Notice>
        {done.warn ? <Notice tone="warning">{done.warn}</Notice> : null}
        <Hint>Ogni ingrediente tolto è un «Consumo parziale» nello Storico della Dispensa: lì puoi correggerlo.</Hint>
        <Button title="Apri la Dispensa" kind="secondary" onPress={() => router.navigate('/dispensa')} />
      </Card>
    );
  }

  const start = () => {
    setTexts(Object.fromEntries(rows.map((it) => [it.key, plain(it.amount)])));
    setBatch(generateId(new Date()));
    setError(null);
    setOpen(true);
  };

  const parsed = rows.map((it) => {
    const v = parseDecimal(texts[it.key] ?? '');
    const available = pantryAmount(data.pantry, it.key);
    const amount = typeof v === 'number' ? v : v === undefined ? 0 : NaN;
    return { it, amount, available, invalid: !Number.isFinite(amount) || amount < 0, short: Number.isFinite(amount) && amount > available + 1e-9 };
  });
  const removable = parsed.filter((p) => !p.invalid && !p.short && p.amount > 0);

  const confirm = () => {
    if (busy.current || !batch) return;
    if (parsed.some((p) => p.invalid)) return setError('Controlla le quantità: scrivi un numero (0 per non togliere un ingrediente).');
    if (removable.length === 0) return setError('Niente da togliere.');
    busy.current = true;
    const requests: RemovalRequest[] = removable.map((p) => ({ key: p.it.key, amount: p.amount }));
    const now = new Date();
    const preview = removeFromPantry(data.pantry, requests, batch, () => generateId(new Date()), now);
    update((d) => {
      const r = removeFromPantry(d.pantry, requests, batch, () => generateId(new Date()), now);
      return r.already ? d : withPantry(d, r.pantry);
    });
    const unit = (key: string) => rows.find((it) => it.key === key)?.unit ?? 'g';
    const name = (key: string) => rows.find((it) => it.key === key)?.item.nameIt ?? key;
    const skipped = parsed.filter((p) => p.short).map((p) => `${p.it.item.nameIt} (ne risultano ${qty(p.it.unit, p.available)})`);
    setDone({
      signature,
      text: preview.already
        ? 'Queste quantità erano già state tolte: niente è cambiato.'
        : `Tolto dalla dispensa: ${preview.done.map((r) => `${name(r.key)} ${qty(unit(r.key), r.amount)}`).join(', ')}.`,
      warn: skipped.length ? `Non tolti, perché la quantità segnata in dispensa non basta: ${skipped.join('; ')}. Controlla in Dispensa.` : null,
    });
    setOpen(false);
    busy.current = false;
  };

  return (
    <Card title="Togli dalla dispensa">
      {!open ? (
        <>
          <Hint>Registra in dispensa il consumo di questi ingredienti, come se lo facessi a mano da lì. Prima vedi le quantità e puoi correggerle.</Hint>
          {last ? <Notice tone="warning">Oggi hai già tolto dalla dispensa da qui alle {hhmm(last)}: controlla di non togliere due volte la stessa quantità.</Notice> : null}
          <Button title="Togli dalla dispensa" kind="secondary" onPress={start} />
        </>
      ) : (
        <>
          <Hint>Prima la confezione già aperta, poi la partita comprata per prima, poi una confezione chiusa. Scrivi 0 per non togliere un ingrediente.</Hint>
          {parsed.map(({ it, available, invalid, short }) => (
            <View key={it.key} style={{ gap: 4, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{it.item.nameIt}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <TextInput
                  value={texts[it.key] ?? ''}
                  onChangeText={(t) => {
                    setTexts((x) => ({ ...x, [it.key]: t }));
                    setError(null);
                  }}
                  keyboardType="decimal-pad"
                  accessibilityLabel={`Quantità da togliere di ${it.item.nameIt}`}
                  style={[styles.input, { width: 110, paddingVertical: 6 }]}
                />
                <Text style={{ color: colors.muted }}>{it.unit === 'capsule' ? 'capsule' : 'g'}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>· in dispensa {qty(it.unit, available)}</Text>
              </View>
              {invalid ? <Text style={{ color: colors.danger, fontSize: 13 }}>Scrivi un numero.</Text> : null}
              {short ? (
                <View style={{ gap: 2 }}>
                  <Text style={{ color: colors.danger, fontSize: 13 }}>
                    La quantità segnata in dispensa non basta (ne risultano {qty(it.unit, available)}): questo ingrediente non verrà tolto.
                  </Text>
                  <Pressable accessibilityRole="link" onPress={() => router.navigate('/dispensa')} hitSlop={6}>
                    <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '600' }}>Controlla in Dispensa ›</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))}
          {error ? <Text style={{ color: colors.danger, fontSize: 14 }}>{error}</Text> : null}
          <Button
            title={removable.length ? `Conferma: togli ${removable.length} ${removable.length === 1 ? 'ingrediente' : 'ingredienti'}` : 'Niente da togliere'}
            onPress={confirm}
            disabled={removable.length === 0}
          />
          <Button title="Annulla" kind="secondary" onPress={() => setOpen(false)} />
          <Hint>Non scrive nel diario né nella Spesa.</Hint>
        </>
      )}
    </Card>
  );
}
