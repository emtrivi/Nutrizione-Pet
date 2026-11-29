// Anteprima degli ingredienti delle giornate tipo: quali giornate e quante volte ciascuna.
// Stesso calcolo della Spesa (verdure cotte → crude, confronto con la dispensa, prezzi del catalogo), senza margine.
// Solo da guardare: non scrive nel diario, nella Spesa o nella Dispensa e non si salva.

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useData } from '../data/DataContext';
import {
  RECIPE_CATEGORY_LABELS,
  VEGETABLE_COOKING_YIELD,
  amountsByDog,
  chosenMeals,
  dayPlanRows,
  dayPreview,
  getCatalog,
  mealPlanFor,
  missingCount,
  type Dog,
  type ShoppingItem,
} from '../engine';
import { Card, Explain, Hint, Notice, Screen } from '../ui/components';
import { formatEuro, formatGrams, formatNumber } from '../ui/format';
import { pctText } from '../ui/recipe/MealsCard';
import { RemoveFromPantry } from '../ui/RemoveFromPantry';
import { Stepper } from '../ui/Stepper';
import { colors } from '../ui/theme';

const catalog = getCatalog();
const SECTION_LABEL: Record<ShoppingItem['section'], string> = { ...RECIPE_CATEGORY_LABELS, integratori: 'Integratori' };
const YIELD = formatNumber(VEGETABLE_COOKING_YIELD.cooked_steamed ?? 0.9, 1);
const dayWord = (n: number) => (n === 1 ? 'giorno' : 'giorni');
const quantity = (it: Pick<ShoppingItem, 'unit'>, amount: number) =>
  it.unit === 'capsule' ? `${formatNumber(amount)} ${amount === 1 ? 'capsula' : 'capsule'}` : formatGrams(amount);

/** «di cui Garmr 400 g, Ker 500 g, Luna 0 g»: tutti i cani, anche con 0. */
function ByDog({ it, dogs }: { it: ShoppingItem; dogs: Dog[] }) {
  if (dogs.length < 2) return null;
  const parts = amountsByDog(it, dogs).map(({ dog, amount }) => `${dog.name} ${quantity(it, amount)}`);
  return <Text style={{ fontSize: 13, color: colors.muted }}>di cui {parts.join(', ')}</Text>;
}

function MealChip({ label, selected, onPress, a11y }: { label: string; selected: boolean; onPress: () => void; a11y: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={a11y}
      onPress={onPress}
      hitSlop={4}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primarySoft : colors.card,
      }}
    >
      <Text style={{ fontSize: 14, color: selected ? colors.primary : colors.muted }}>{selected ? '☑' : '☐'}</Text>
      <Text style={{ fontSize: 14, color: selected ? colors.primary : colors.muted, fontWeight: selected ? '600' : '400' }}>{label}</Text>
    </Pressable>
  );
}

function SectionHead({ items, i }: { items: ShoppingItem[]; i: number }) {
  const it = items[i] as ShoppingItem;
  if (i > 0 && items[i - 1]!.section === it.section) return null;
  return <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8 }}>{SECTION_LABEL[it.section]}</Text>;
}

export default function AnteprimaScreen() {
  const { data } = useData();
  const [times, setTimes] = useState<Record<string, number>>({});
  // Pasti scelti per giornata e per cane (indici; senza voce = tutti). Non si salvano.
  const [meals, setMeals] = useState<Record<string, Record<string, number[]>>>({});
  const plans = data.dayPlans;
  const preview = dayPreview(
    plans.map((p) => ({ planId: p.id, times: times[p.id] ?? 0, meals: meals[p.id] })),
    plans,
    data.dogs,
    data.recipes,
    catalog,
    data.prices,
    data.pantry,
    data.meals,
  );
  const toggleMeal = (planId: string, dogId: string, count: 1 | 2 | 3, meal: number) =>
    setMeals((m) => {
      const current = chosenMeals(m[planId]?.[dogId], count);
      const next = current.includes(meal) ? current.filter((x) => x !== meal) : [...current, meal].sort();
      return { ...m, [planId]: { ...m[planId], [dogId]: next } };
    });
  const needed = new Map(preview.totalNeeded.items.map((it) => [it.key, it]));

  return (
    <Screen>
      <Explain>
        Scegli le giornate tipo e quante volte ciascuna: vedi gli ingredienti di ogni giornata e il totale, confrontato con la dispensa.
        È solo da guardare: non cambia il diario, la Spesa o la Dispensa e non si salva.
      </Explain>

      <Card title="Giornate e quante volte">
        {plans.length === 0 ? <Hint>Non hai ancora giornate tipo: creale nella scheda Cani.</Hint> : null}
        {plans.map((p) => {
          const missing = missingCount(p, data.dogs, data.recipes);
          return (
            <View key={p.id} style={{ gap: 6, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{p.name}</Text>
              {missing > 0 ? <Text style={{ fontSize: 13, color: colors.warningText }}>Ricetta mancante: quel cane non è contato.</Text> : null}
              <Stepper label={`volte ${p.name}`} value={times[p.id] ?? 0} onChange={(v) => setTimes((t) => ({ ...t, [p.id]: v }))} unit={(n) => dayWord(n)} />
              {(times[p.id] ?? 0) > 0
                ? dayPlanRows(p, data.dogs, data.recipes)
                    .filter((r) => r.recipe)
                    .map(({ dog }) => {
                      const mp = mealPlanFor(data.meals, dog.id);
                      const chosen = chosenMeals(meals[p.id]?.[dog.id], mp.count);
                      return (
                        <View key={dog.id} style={{ gap: 4 }}>
                          <Text style={{ fontSize: 14, color: colors.text }}>
                            {dog.name}: {chosen.length === mp.count ? (mp.count === 1 ? 'il pasto del giorno' : 'tutti i pasti') : chosen.length === 0 ? 'nessun pasto (non contato)' : `${chosen.length} ${chosen.length === 1 ? 'pasto' : 'pasti'} su ${mp.count}`}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                            {Array.from({ length: mp.count }, (_, i) => (
                              <MealChip
                                key={i}
                                label={mp.count === 1 ? 'Pasto 1' : `Pasto ${i + 1} · ${pctText(mp.pcts[i] ?? 0)}`}
                                selected={chosen.includes(i)}
                                a11y={`${p.name}, ${dog.name}: pasto ${i + 1}`}
                                onPress={() => toggleMeal(p.id, dog.id, mp.count, i)}
                              />
                            ))}
                          </View>
                        </View>
                      );
                    })
                : null}
            </View>
          );
        })}
        {plans.length > 0 ? (
          <Text style={{ fontSize: 15, color: colors.muted }}>
            In tutto: {preview.days} {dayWord(preview.days)}
          </Text>
        ) : null}
      </Card>

      {preview.perDay.map(({ plan, times: n, forecast, missing, partial }) => (
        <Card key={plan.id} title={`${plan.name} · ${partial ? 'pasti scelti' : 'un giorno'}`}>
          <Hint>
            Tutti i cani insieme, {partial ? 'solo i pasti scelti, una volta' : 'per un giorno'} (scelta {n} {n === 1 ? 'volta' : 'volte'}).
          </Hint>
          {missing.map((m) => (
            <Notice key={m.dog.id} tone="warning">
              Ricetta mancante per {m.dog.name}: è stata eliminata, non è contata.
            </Notice>
          ))}
          {forecast.items.length === 0 ? <Hint>Nessuna ricetta in questa giornata.</Hint> : null}
          {forecast.items.map((it, i) => (
            <View key={it.key}>
              <SectionHead items={forecast.items} i={i} />
              <View style={{ flexDirection: 'row', gap: 8, paddingTop: 4 }}>
                <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>{it.item.nameIt}</Text>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{quantity(it, it.amount)}</Text>
              </View>
              <View style={{ paddingBottom: 4 }}>
                <ByDog it={it} dogs={data.dogs} />
              </View>
            </View>
          ))}
        </Card>
      ))}

      {preview.days > 0 ? (
        <Card title={`Totale di ${preview.days} ${preview.perDay.some((d) => d.partial) ? (preview.days === 1 ? 'volta' : 'volte') : dayWord(preview.days)}`}>
          {preview.total.items.length === 0 ? <Hint>Nessun ingrediente.</Hint> : null}
          {preview.total.items.map((it, i) => {
            const cost = needed.get(it.key)?.cost ?? null;
            return (
              <View key={it.key}>
                <SectionHead items={preview.total.items} i={i} />
                <View style={{ paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: colors.border, gap: 2 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>{it.item.nameIt}</Text>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{quantity(it, it.amount)}</Text>
                  </View>
                  <ByDog it={it} dogs={data.dogs} />
                  <Text style={{ fontSize: 13, color: it.toBuy > 0 ? colors.text : colors.green }}>
                    Serve {quantity(it, it.amount)}, in dispensa {quantity(it, it.inPantry)},{' '}
                    {it.toBuy > 0 ? `ne manca ${quantity(it, it.toBuy)}` : 'non manca niente'}.
                  </Text>
                  {it.rawEstimate !== null && it.toBuy > 0 ? (
                    <Text style={{ fontSize: 13, color: colors.warningText }}>
                      Peso a cotto. Da comprare crudi circa {formatGrams(it.rawEstimate)} (stima: resa di cottura {YIELD}).
                    </Text>
                  ) : null}
                  {it.cookedNotConverted ? (
                    <Text style={{ fontSize: 13, color: colors.warningText }}>Peso a cotto: da comprare in base alla resa (non convertito).</Text>
                  ) : null}
                  <Text style={{ fontSize: 12, color: colors.muted }}>
                    {cost !== null ? `prezzo previsto ${formatEuro(cost)}` : 'prezzo non inserito'}
                    {cost !== null && it.toBuy > 0 && it.cost !== null ? ` · da comprare ${formatEuro(it.cost)}` : ''}
                  </Text>
                </View>
              </View>
            );
          })}
          <View style={{ gap: 2, marginTop: 8 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>
              Prezzo previsto: {formatEuro(preview.totalNeeded.total)}
              {preview.totalNeeded.incomplete ? ' — incompleto' : ''}
            </Text>
            <Text style={{ fontSize: 15, color: colors.text }}>
              Di cui da comprare (tolta la dispensa): {formatEuro(preview.total.total)}
              {preview.total.incomplete ? ' — incompleto' : ''}
            </Text>
            {preview.totalNeeded.incomplete ? <Hint>Mancano dei prezzi: si inseriscono nel Catalogo.</Hint> : null}
            <Hint>Stesso calcolo della Spesa, senza margine. Le verdure cotte da comprare crude sono una stima.</Hint>
          </View>
        </Card>
      ) : plans.length > 0 ? (
        <Hint>Scegli almeno una giornata con il +.</Hint>
      ) : null}
      {preview.days > 0 ? (
        <RemoveFromPantry items={preview.total.items} signature={JSON.stringify(preview.total.items.map((it) => [it.key, it.amount]))} />
      ) : null}
    </Screen>
  );
}
