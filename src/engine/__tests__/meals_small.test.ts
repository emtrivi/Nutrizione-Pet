// Divisione tra i pasti al grammo per le quantità piccole (30/11/2026). Conti fatti a mano.
// Sotto i 30 g al giorno: ogni pasto la sua parte per difetto, i grammi che avanzano ai pasti con la parte decimale
// più grande (a parità al primo). Dai 30 g in su: come prima, ai 5 g con il resto sul pasto più grande.
import { describe, expect, it } from 'vitest';
import { getCatalog } from '../bundledData';
import { recipeLinesForMeals } from '../dayPlans';
import { SMALL_AMOUNT_G, equalPcts, splitGrams, splitRecipe, type DogMealPlan } from '../meals';
import type { Recipe } from '../recipes';

const catalog = getCatalog();
const OIL = 'food:olive_oil';
const BEEF = 'food:beef_mid_10';
const OMEGOR = 'supplement:omegor_vitality';
const plan = (count: 1 | 2 | 3, pcts = equalPcts(count)): DogMealPlan => ({ count, pcts, capsules: {} });
const split = (key: string, amount: number, p: DogMealPlan) => splitRecipe([{ key, amount }], catalog, p).meals.map((m) => m.find((l) => l.key === key)?.amount ?? 0);

describe('al grammo, sotto i 30 g', () => {
  it('soglia: 30 g', () => {
    expect(SMALL_AMOUNT_G).toBe(30);
    expect(catalog.get(OIL)?.kind).toBe('food');
  });
  it('olio 15 g al 50/50: 7,5 + 7,5 → 7 + 7, avanza 1 g → al pasto 1 → 8 + 7 (prima: 10 + 5)', () => {
    expect(split(OIL, 15, plan(2))).toEqual([8, 7]);
  });
  it('olio 13 g al 50/50: 6,5 + 6,5 → 6 + 6, avanza 1 g → 7 + 6 (prima: 8 + 5)', () => {
    expect(split(OIL, 13, plan(2))).toEqual([7, 6]);
  });
  it('29 g al 50/50: 14,5 + 14,5 → 15 + 14', () => {
    expect(split(OIL, 29, plan(2))).toEqual([15, 14]);
  });
  it('29 g al 60/40: 17,4 + 11,6 → 17 + 11, avanza 1 g → al pasto 2 (parte decimale ,6 più grande) → 17 + 12', () => {
    expect(split(OIL, 29, plan(2, [60, 40]))).toEqual([17, 12]);
  });
  it('3 pasti uguali, 20 g: 6,67 ciascuno → 6 + 6 + 6, avanzano 2 g → pasti 1 e 2 → 7 + 7 + 6', () => {
    expect(split(OIL, 20, plan(3))).toEqual([7, 7, 6]);
  });
  it('3 pasti 50/30/20, 17 g: 8,5 + 5,1 + 3,4 → 8 + 5 + 3, avanza 1 g → pasto 1 (,5) → 9 + 5 + 3', () => {
    expect(split(OIL, 17, plan(3, [50, 30, 20]))).toEqual([9, 5, 3]);
  });
  it('grammi con decimali: 12,5 g al 50/50 → 6 + 6, avanza 0,5 → al pasto 1 → 6,5 + 6', () => {
    expect(splitGrams(12.5, [50, 50])).toEqual([6.5, 6]);
  });
  it('quantità piccolissime: 1 g al 50/50 → 1 + 0; 2 g in 3 pasti → 1 + 1 + 0', () => {
    expect(split(OIL, 1, plan(2))).toEqual([1, 0]);
    expect(split(OIL, 2, plan(3))).toEqual([1, 1, 0]);
  });
});

describe('dai 30 g in su: come prima (5 g)', () => {
  it('30 g al 50/50 → 15 + 15', () => {
    expect(split(OIL, 30, plan(2))).toEqual([15, 15]);
  });
  it('30 g al 60/40: pasto 2 = 12 → 10 (ai 5 g), il resto al pasto 1 → 20 + 10', () => {
    expect(split(OIL, 30, plan(2, [60, 40]))).toEqual([20, 10]);
  });
  it('macinato 437 g al 50/50 → 217 + 220, come prima', () => {
    expect(split(BEEF, 437, plan(2))).toEqual([217, 220]);
  });
});

describe('regole da rispettare', () => {
  it('il totale del giorno non cambia mai (da 0,5 a 60 g, 2 e 3 pasti, varie percentuali)', () => {
    const plans = [plan(2), plan(2, [60, 40]), plan(2, [70, 30]), plan(3), plan(3, [50, 30, 20]), plan(3, [20, 30, 50])];
    for (let g = 0.5; g <= 60; g += 0.5) {
      for (const p of plans) {
        const parts = split(OIL, g, p);
        expect(parts.reduce((s, x) => s + x, 0)).toBeCloseTo(g, 9);
        for (const x of parts) expect(x).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('le capsule restano intere e nel loro pasto', () => {
    const s = splitRecipe([{ key: OMEGOR, amount: 2 }], catalog, plan(2));
    expect(s.meals.map((m) => m.find((l) => l.key === OMEGOR)?.amount)).toEqual([1, 1]);
  });
  it('la ricetta non cambia: righe e grammi totali uguali', () => {
    const lines = [
      { key: BEEF, amount: 400 },
      { key: OIL, amount: 15 },
    ];
    const before = JSON.stringify(lines);
    splitRecipe(lines, catalog, plan(2));
    expect(JSON.stringify(lines)).toBe(before);
  });
  it('vale anche per l’anteprima e le giornate tipo: pasto 1 di 2 con olio 15 g → 8 g', () => {
    const r = { lines: [{ key: BEEF, amount: 400, fingerprint: '' }, { key: OIL, amount: 15, fingerprint: '' }] } as Recipe;
    expect(recipeLinesForMeals(r, catalog, plan(2), [0])).toEqual([
      { key: BEEF, amount: 200 },
      { key: OIL, amount: 8 },
    ]);
    expect(recipeLinesForMeals(r, catalog, plan(2), [1])).toEqual([
      { key: BEEF, amount: 200 },
      { key: OIL, amount: 7 },
    ]);
  });
});
