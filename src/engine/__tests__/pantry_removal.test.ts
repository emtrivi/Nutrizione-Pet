// «Togli dalla dispensa» dall'anteprima ingredienti (29/11/2026). Conti fatti a mano.
import { describe, expect, it } from 'vitest';
import { withPantry } from '../../data/personalStore';
import { emptyPersonalData, exportBackup, parseBackup } from '../backup';
import {
  EMPTY_PANTRY,
  addBulk,
  addPackages,
  consumePartial,
  correctConsumption,
  lastRemovalToday,
  pantryAmount,
  removeFromPantry,
  type PantryData,
} from '../pantry';

const now = new Date(2026, 10, 29, 12, 0);
const later = new Date(2026, 10, 29, 18, 30);
const BEEF = 'food:beef_mid_10';
const OAT = 'food:oat_dry';
const CARROT = 'food:carrot_cooked';
const OMEGOR = 'supplement:omegor_vitality';
let n = 0;
const id = () => `id${++n}`;
const rows = (p: PantryData, key: string) =>
  p.lots.filter((l) => l.key === key).map((l) => (l.kind === 'confezioni' ? `${l.packages}×${l.packageSize}` : `${l.kind} ${l.amount} ${l.day}`)).sort();

// Dispensa: macinato 2 × 1.000 + resto 300 (aperta); avena: partita del 10/11 da 500, partita del 20/11 da 1.000,
// 1 confezione da 500; carota partita da 100; Omegor niente.
function sample(): PantryData {
  let p = addPackages(EMPTY_PANTRY, { id: 'm', key: BEEF, day: '2026-11-15', packages: 3, packageSize: 1000 }, now);
  p = consumePartial(p, 'm', { remaining: 2300 }, { resto: 'mr', history: 'h0' }, now);
  p = addBulk(p, { id: 'o1', key: OAT, day: '2026-11-10', grams: 500 }, now);
  p = addBulk(p, { id: 'o2', key: OAT, day: '2026-11-20', grams: 1000 }, now);
  p = addPackages(p, { id: 'oc', key: OAT, day: '2026-11-22', packages: 1, packageSize: 500 }, now);
  p = addBulk(p, { id: 'c', key: CARROT, day: '2026-11-27', grams: 100 }, now);
  return p;
}

describe('da dove toglie', () => {
  const p = sample();
  const r = removeFromPantry(
    p,
    [
      { key: BEEF, amount: 800 },
      { key: OAT, amount: 700 },
    ],
    'b1',
    id,
    now,
  );
  it('macinato 800: prima il resto aperto (300), poi si apre una confezione (500) → 1 × 1.000 + resto 500', () => {
    expect(rows(r.pantry, BEEF)).toEqual(['1×1000', 'resto 500 2026-11-29']);
    expect(pantryAmount(r.pantry, BEEF)).toBe(1500); // 2.300 − 800
  });
  it('avena 700: prima la partita comprata per prima (500, sparisce), poi la successiva (1.000 → 800); la confezione resta', () => {
    expect(rows(r.pantry, OAT)).toEqual(['1×500', 'partita 800 2026-11-20']);
  });
  it('ogni ingrediente tolto è un «Consumo parziale» nello storico, dall’anteprima, con le righe di origine', () => {
    const entries = r.pantry.history.filter((e) => e.type === 'consumo' && e.batch === 'b1');
    expect(entries).toEqual([
      expect.objectContaining({ key: BEEF, consumed: 800, remaining: 1500, lotKind: 'resto', origin: 'anteprima', day: '2026-11-29' }),
      expect.objectContaining({ key: OAT, consumed: 700, remaining: 1300, lotKind: 'partita', origin: 'anteprima' }),
    ]);
    expect(r.done).toEqual([
      { key: BEEF, amount: 800 },
      { key: OAT, amount: 700 },
    ]);
  });
});

describe('se in dispensa ce n’è meno', () => {
  const p = sample();
  const r = removeFromPantry(
    p,
    [
      { key: CARROT, amount: 300 },
      { key: OMEGOR, amount: 2 },
      { key: OAT, amount: 100 },
    ],
    'b2',
    id,
    now,
  );
  it('quell’ingrediente non si toglie e si sa quanto ne risulta; gli altri sì', () => {
    expect(r.notEnough).toEqual([
      { key: CARROT, amount: 300, available: 100 },
      { key: OMEGOR, amount: 2, available: 0 },
    ]);
    expect(r.done).toEqual([{ key: OAT, amount: 100 }]);
    expect(rows(r.pantry, CARROT)).toEqual(['partita 100 2026-11-27']);
    expect(pantryAmount(r.pantry, OAT)).toBe(1900);
  });
  it('niente quantità negative', () => {
    for (const l of r.pantry.lots) expect(l.kind === 'confezioni' ? l.packages : l.amount).toBeGreaterThan(0);
  });
  it('tutto insufficiente: la dispensa non cambia', () => {
    const q = removeFromPantry(p, [{ key: CARROT, amount: 1000 }], 'b3', id, now);
    expect(q.pantry).toBe(p);
    expect(q.done).toEqual([]);
  });
  it('quantità 0 o negative si ignorano', () => {
    const q = removeFromPantry(p, [{ key: OAT, amount: 0 }, { key: BEEF, amount: -5 }], 'b4', id, now);
    expect(q.pantry).toBe(p);
  });
});

describe('la stessa quantità non si toglie due volte', () => {
  it('la stessa conferma (stesso codice) arrivata due volte: la seconda non cambia niente', () => {
    const first = removeFromPantry(sample(), [{ key: OAT, amount: 700 }], 'doppio', id, now);
    const second = removeFromPantry(first.pantry, [{ key: OAT, amount: 700 }], 'doppio', id, now);
    expect(second.already).toBe(true);
    expect(second.pantry).toBe(first.pantry);
    expect(pantryAmount(second.pantry, OAT)).toBe(1300);
    expect(second.pantry.history.filter((e) => e.type === 'consumo' && e.batch === 'doppio')).toHaveLength(1);
  });
  it('per l’avviso «oggi hai già tolto»: ora dell’ultima volta di oggi', () => {
    const p = sample();
    expect(lastRemovalToday(p, now)).toBeNull();
    const r = removeFromPantry(p, [{ key: OAT, amount: 100 }], 'b5', id, now);
    expect(lastRemovalToday(r.pantry, later)).toBe(now.toISOString());
    expect(lastRemovalToday(r.pantry, new Date(2026, 10, 30, 9))).toBeNull(); // il giorno dopo
  });
});

describe('il consumo tolto da qui si corregge dopo, come gli altri', () => {
  const r = removeFromPantry(sample(), [{ key: BEEF, amount: 800 }, { key: OAT, amount: 700 }], 'b6', id, now);
  const beefId = r.pantry.history.find((e) => e.type === 'consumo' && e.batch === 'b6' && e.key === BEEF)!.id;
  const oatId = r.pantry.history.find((e) => e.type === 'consumo' && e.batch === 'b6' && e.key === OAT)!.id;
  it('macinato da 800 a 600: 200 tornano nel resto della confezione aperta (500 → 700)', () => {
    const c = correctConsumption(r.pantry, beefId, 600, id, later);
    expect(c.ok && rows(c.pantry, BEEF)).toEqual(['1×1000', 'resto 700 2026-11-29']);
  });
  it('avena da 700 a 900: altri 200 dalla stessa partita (800 → 600)', () => {
    const c = correctConsumption(r.pantry, oatId, 900, id, later);
    expect(c.ok && rows(c.pantry, OAT)).toEqual(['1×500', 'partita 600 2026-11-20']);
  });
  it('avena da 700 a 0: tutto torna al suo posto, anche la partita del 10/11', () => {
    const c = correctConsumption(r.pantry, oatId, 0, id, later);
    expect(c.ok && rows(c.pantry, OAT)).toEqual(['1×500', 'partita 1000 2026-11-20', 'partita 500 2026-11-10']);
  });
});

describe('non scrive nel diario né nella Spesa; backup', () => {
  it('diario e Spesa restano uguali', () => {
    const d = { ...emptyPersonalData(), pantry: sample() };
    const r = removeFromPantry(d.pantry, [{ key: OAT, amount: 100 }], 'b7', id, now);
    const after = withPantry(d, r.pantry);
    expect(after.diary).toBe(d.diary);
    expect(after.shopping).toBe(d.shopping);
  });
  it('i consumi dall’anteprima entrano in «Esporta tutto» e tornano uguali', () => {
    const r = removeFromPantry(sample(), [{ key: OAT, amount: 100 }], 'b8', id, now);
    const back = parseBackup(exportBackup({ ...emptyPersonalData(), pantry: r.pantry }, later, 'x'), later);
    expect(back.ok && back.data.pantry).toEqual(r.pantry);
  });
});
