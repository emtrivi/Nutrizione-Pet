/// <reference types="node" />
// Estetica «Blu e crema» (0.10.1): il blu principale si distingue dal viola «da verificare» e dal verde del
// semaforo, anche simulando i difetti di vista dei colori più comuni; i colori del semaforo non cambiano.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STATUS_COLORS, colors } from '../theme';

type RGB = [number, number, number];
const hex = (h: string): RGB => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16)) as RGB;
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c: number) => 255 * (Math.min(1, Math.max(0, c)) <= 0.0031308 ? 12.92 * Math.max(0, c) : 1.055 * Math.min(1, c) ** (1 / 2.4) - 0.055);
function lab([r8, g8, b8]: RGB): RGB {
  const [r, g, b] = [lin(r8), lin(g8), lin(b8)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const deltaE = (a: RGB, b: RGB) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]!));
// Simulazione dei difetti di vista dei colori (Machado 2009, gravità massima).
const CVD: Record<string, number[][]> = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const simulate = (c: RGB, m: number[][]): RGB => {
  const l = c.map(lin);
  return m.map((row) => unlin(row.reduce((s, k, j) => s + k * l[j]!, 0))) as RGB;
};
const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);

const primary = hex(colors.primary);

describe('colori del semaforo e «da verificare»', () => {
  it('sono quelli di sempre', () => {
    expect(STATUS_COLORS).toEqual({ green: '#2E7D32', orange: '#C26A00', red: '#B3261E', violet: '#7B3FA0', violetBg: '#F1E8F7' });
    for (const k of Object.keys(STATUS_COLORS) as (keyof typeof STATUS_COLORS)[]) expect(colors[k]).toBe(STATUS_COLORS[k]);
  });
});

describe('il blu principale non si confonde', () => {
  it('con il viola «da verificare»: ben distinto a vista normale e con i difetti di vista dei colori', () => {
    const v = hex(STATUS_COLORS.violet);
    expect(deltaE(primary, v)).toBeGreaterThan(50);
    for (const m of Object.values(CVD)) expect(deltaE(simulate(primary, m), simulate(v, m))).toBeGreaterThan(20);
  });
  it('con il verde «tutto bene» del semaforo', () => {
    const g = hex(STATUS_COLORS.green);
    expect(deltaE(primary, g)).toBeGreaterThan(50);
    for (const m of Object.values(CVD)) expect(deltaE(simulate(primary, m), simulate(g, m))).toBeGreaterThan(15);
  });
  it('il testo bianco sui pulsanti si legge bene (contrasto almeno 7)', () => {
    expect(1.05 / (luminance(primary) + 0.05)).toBeGreaterThan(7);
  });
});

describe('barra in basso', () => {
  it('le icone esistono nella famiglia Ionicons (a linea e piene)', () => {
    const glyphs = JSON.parse(
      readFileSync(join(__dirname, '..', '..', '..', 'node_modules', '@expo', 'vector-icons', 'build', 'vendor', 'react-native-vector-icons', 'glyphmaps', 'Ionicons.json'), 'utf8'),
    );
    const src = readFileSync(join(__dirname, '..', '..', 'app', '(tabs)', '_layout.tsx'), 'utf8');
    const names = [...src.matchAll(/\['([a-z-]+)', '([a-z-]+)'\]/g)].flatMap((m) => [m[1]!, m[2]!]);
    expect(names).toHaveLength(12);
    for (const n of names) expect(glyphs[n], n).toBeDefined();
  });

  it('le icone hanno tutto il loro spazio (sul telefono 31 × 28 punti): niente margini attorno all’icona', () => {
    const src = readFileSync(join(__dirname, '..', '..', 'app', '(tabs)', '_layout.tsx'), 'utf8');
    const tabIcon = src.slice(src.indexOf('function TabIcon'), src.indexOf('export default'));
    const size = Number(/const TAB_ICON_SIZE = (\d+);/.exec(src)?.[1]);
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThanOrEqual(25);
    expect(tabIcon).toContain('size={TAB_ICON_SIZE}');
    expect(tabIcon).not.toMatch(/padding/);
    // il fondino è uno sfondo in posizione assoluta, non un contenitore che stringe l'icona
    expect(tabIcon).toContain("position: 'absolute'");
  });
});
