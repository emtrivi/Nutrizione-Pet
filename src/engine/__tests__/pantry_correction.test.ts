// Correzione di un consumo parziale già registrato (29/11/2026). Conti fatti a mano.
import { describe, expect, it } from 'vitest';
import { emptyPersonalData, exportBackup, parseBackup } from '../backup';
import {
  EMPTY_PANTRY,
  addBulk,
  addPackages,
  consumePartial,
  correctConsumption,
  packageFinished,
  pantryAmount,
  sanitizePantry,
  type PantryData,
} from '../pantry';

const now = new Date(2026, 10, 29, 10, 0);
const later = new Date(2026, 10, 30, 9, 0);
const BEEF = 'food:beef_mid_10';
const OAT = 'food:oat_dry';
let n = 0;
const id = () => `id${++n}`;
const rows = (p: PantryData, key: string) =>
  p.lots.filter((l) => l.key === key).map((l) => (l.kind === 'confezioni' ? `${l.packages}×${l.packageSize}` : `${l.kind} ${l.amount}`)).sort();
function fix(p: PantryData, consumoId: string, value: number, at = later): PantryData {
  const r = correctConsumption(p, consumoId, value, id, at);
  if (!r.ok) throw new Error(`correzione rifiutata: ${r.reason}`);
  return r.pantry;
}

describe('consumo parziale su una partita', () => {
  // partita da 10.000 g, consumati 3.500 → restano 6.500
  let p = addBulk(EMPTY_PANTRY, { id: 'sfusa', key: OAT, day: '2026-11-20', grams: 10000 }, now);
  p = consumePartial(p, 'sfusa', { consumed: 3500 }, { resto: 'r', history: 'c1' }, now);

  it('in meno: consumati davvero 3.000 → la partita torna a 7.000 g', () => {
    const q = fix(p, 'c1', 3000);
    expect(rows(q, OAT)).toEqual(['partita 7000']);
    expect(q.lots[0]).toMatchObject({ id: 'sfusa', day: '2026-11-20', bought: 10000 });
  });

  it('in più: consumati davvero 4.000 → restano 6.000 g', () => {
    expect(rows(fix(p, 'c1', 4000), OAT)).toEqual(['partita 6000']);
  });

  it('lo storico tiene il consumo corretto e aggiunge la «correzione» con prima e dopo', () => {
    const q = fix(p, 'c1', 3000);
    const c = q.history.find((e) => e.id === 'c1')!;
    expect(c).toMatchObject({ type: 'consumo', consumed: 3000, remaining: 7000 });
    expect(q.history.at(-1)).toMatchObject({ type: 'correzione', key: OAT, consumoId: 'c1', consumoDay: '2026-11-29', day: '2026-11-30', before: 3500, after: 3000 });
  });

  it('si può correggere più volte; il totale torna sempre', () => {
    let q = fix(p, 'c1', 3000);
    q = fix(q, 'c1', 5000);
    q = fix(q, 'c1', 3500);
    expect(rows(q, OAT)).toEqual(['partita 6500']);
    expect(q.history.filter((e) => e.type === 'correzione').map((e) => (e.type === 'correzione' ? [e.before, e.after] : null))).toEqual([
      [3500, 3000],
      [3000, 5000],
      [5000, 3500],
    ]);
  });

  it('la partita finita del tutto con il consumo: correggendo in meno torna la riga con la sua data', () => {
    let q = addBulk(EMPTY_PANTRY, { id: 'sfusa', key: OAT, day: '2026-11-20', grams: 1000 }, now);
    q = consumePartial(q, 'sfusa', { remaining: 0 }, { resto: 'r', history: 'c' }, now);
    expect(q.lots).toEqual([]);
    q = fix(q, 'c', 900);
    expect(q.lots).toEqual([expect.objectContaining({ id: 'sfusa', kind: 'partita', amount: 100, day: '2026-11-20' })]);
  });
});

describe('consumo parziale su confezioni', () => {
  // 3 confezioni da 1.000 g, consumati 300 → 2 confezioni + resto 700
  let p = addPackages(EMPTY_PANTRY, { id: 'm', key: BEEF, day: '2026-11-20', packages: 3, packageSize: 1000 }, now);
  p = consumePartial(p, 'm', { consumed: 300 }, { resto: 'mr', history: 'c1' }, now);

  it('partenza: 2 × 1.000 + resto 700', () => {
    expect(rows(p, BEEF)).toEqual(['2×1000', 'resto 700']);
  });
  it('in meno (200): il resto torna a 800', () => {
    expect(rows(fix(p, 'c1', 200), BEEF)).toEqual(['2×1000', 'resto 800']);
  });
  it('a 0: il resto torna una confezione intera → 3 × 1.000, nessun resto', () => {
    expect(rows(fix(p, 'c1', 0), BEEF)).toEqual(['3×1000']);
  });
  it('in più (1.200): prima il resto da 700, poi si apre una confezione → 1 × 1.000 + resto 800', () => {
    const q = fix(p, 'c1', 1200);
    expect(rows(q, BEEF)).toEqual(['1×1000', 'resto 800']);
    expect(pantryAmount(q, BEEF)).toBe(1800); // 3.000 − 1.200
  });
  it('e poi di nuovo in meno (300): si torna a 2 × 1.000 + resto 700', () => {
    const q = fix(fix(p, 'c1', 1200), 'c1', 300);
    expect(pantryAmount(q, BEEF)).toBe(2700);
    expect(rows(q, BEEF)).toEqual(['2×1000', 'resto 700']);
  });
});

describe('in dispensa non basta', () => {
  it('partita da 1.000, consumati 400; correggere a 2.000 vorrebbe togliere altri 1.600 ma ce ne sono 600: rifiutato, niente cambia', () => {
    let p = addBulk(EMPTY_PANTRY, { id: 's', key: OAT, day: '2026-11-20', grams: 1000 }, now);
    p = consumePartial(p, 's', { consumed: 400 }, { resto: 'r', history: 'c' }, now);
    const r = correctConsumption(p, 'c', 2000, id, later);
    expect(r).toEqual({ ok: false, reason: 'non_basta', available: 600, extra: 1600 });
  });
  it('valori non validi o voce sbagliata: rifiutati', () => {
    let p = addBulk(EMPTY_PANTRY, { id: 's', key: OAT, day: '2026-11-20', grams: 1000 }, now);
    p = consumePartial(p, 's', { consumed: 400 }, { resto: 'r', history: 'c' }, now);
    expect(correctConsumption(p, 'c', -1, id, later)).toEqual({ ok: false, reason: 'non_valido' });
    expect(correctConsumption(p, 'nessuno', 10, id, later)).toEqual({ ok: false, reason: 'non_trovato' });
    expect(correctConsumption(p, 'c', 400, id, later)).toEqual({ ok: true, pantry: p }); // uguale: niente da fare
  });
});

describe('«Finita» resta separata', () => {
  it('una voce «finita» non si corregge da qui', () => {
    let p = addPackages(EMPTY_PANTRY, { id: 'm', key: BEEF, day: '2026-11-20', packages: 2, packageSize: 1000 }, now);
    p = packageFinished(p, 'm', 'f1', now);
    expect(correctConsumption(p, 'f1', 100, id, later)).toEqual({ ok: false, reason: 'non_trovato' });
  });
});

describe('consumi registrati prima di questo aggiornamento (senza righe di origine)', () => {
  // come li salvava la 0.10.1: niente «parts»
  const base = (() => {
    let p = addBulk(EMPTY_PANTRY, { id: 's', key: OAT, day: '2026-11-20', grams: 5000 }, now);
    p = consumePartial(p, 's', { consumed: 1000 }, { resto: 'r', history: 'old' }, now);
    return { ...p, history: p.history.map((e) => (e.type === 'consumo' ? { ...e, parts: undefined } : e)) } as PantryData;
  })();
  it('in meno: la differenza torna in un «Resto» del prodotto', () => {
    const q = fix(base, 'old', 600);
    expect(rows(q, OAT)).toEqual(['partita 4000', 'resto 400']);
  });
  it('in più: si toglie con l’ordine solito (resto, partita più vecchia, confezioni)', () => {
    const q = fix(base, 'old', 1500);
    expect(rows(q, OAT)).toEqual(['partita 3500']);
  });
});

describe('dati salvati e backup', () => {
  it('righe di origine e correzioni entrano in «Esporta tutto» e tornano uguali', () => {
    let p = addBulk(EMPTY_PANTRY, { id: 's', key: OAT, day: '2026-11-20', grams: 5000 }, now);
    p = consumePartial(p, 's', { consumed: 1000 }, { resto: 'r', history: 'c' }, now);
    p = fix(p, 'c', 800);
    const back = parseBackup(exportBackup({ ...emptyPersonalData(), pantry: p }, later, 'x'), later);
    expect(back.ok && back.data.pantry).toEqual(p);
  });
  it('backup vecchi: consumi senza righe di origine si leggono come prima; dati rotti si scartano', () => {
    const old = sanitizePantry({
      lots: [],
      history: [
        { id: 'c', at: '', day: '2026-11-21', type: 'consumo', key: OAT, lotKind: 'partita', consumed: 300, remaining: 700 },
        { id: 'k', at: '', day: '2026-11-22', type: 'correzione', key: OAT, consumoId: 'c', consumoDay: '2026-11-21', before: 300, after: 200 },
        { id: 'x', at: '', day: '2026-11-22', type: 'consumo', key: OAT, lotKind: 'partita', consumed: 1, remaining: 1, parts: [{ lotId: 's', kind: 'partita', amount: 1 }, { rotta: true }] },
      ],
    });
    expect(old.history[0]).toEqual({ id: 'c', at: '', day: '2026-11-21', type: 'consumo', key: OAT, lotKind: 'partita', consumed: 300, remaining: 700 });
    expect(old.history[1]).toMatchObject({ type: 'correzione', before: 300, after: 200 });
    expect(old.history[2]).toMatchObject({ parts: [{ lotId: 's', kind: 'partita', amount: 1, packageSize: 0, day: '', bought: 0, restoId: null }] });
  });
});
