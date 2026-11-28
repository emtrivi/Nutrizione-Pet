// Colori e misure dell'app.
//
// Estetica (richiesta 2, 28/11/2026): due proposte, «A» e «B», oltre all'aspetto attuale. Cambiano solo
// colori di base, caratteri dei titoli, spazi, angoli e icone della barra in basso. I colori del semaforo
// (verde, arancione, rosso) e il viola «da verificare» sono IDENTICI in tutte le versioni.
// Quale versione si usa: ACTIVE_THEME qui sotto. Per le immagini di prova si può forzare con la variabile
// EXPO_PUBLIC_TEMA (A o B) al momento di costruire l'anteprima web.

export type ThemeName = 'attuale' | 'A' | 'B';

const ACTIVE_THEME: ThemeName = 'attuale';

const fromEnv = process.env.EXPO_PUBLIC_TEMA;
export const themeName: ThemeName = fromEnv === 'A' || fromEnv === 'B' || fromEnv === 'attuale' ? fromEnv : ACTIVE_THEME;

/** Colori del semaforo e «da verificare»: uguali in tutte le versioni (non toccare per l'estetica). */
export const STATUS_COLORS = {
  green: '#2E7D32',
  orange: '#C26A00',
  red: '#B3261E',
  violet: '#7B3FA0',
  violetBg: '#F1E8F7',
} as const;

const BASE = {
  attuale: {
    background: '#F6F4EF',
    card: '#FFFFFF',
    text: '#1F2328',
    muted: '#5F6670',
    border: '#E3E0D8',
    primary: '#2F6B4F',
    primaryText: '#FFFFFF',
    primarySoft: '#E6F0EA',
    warningBg: '#FFF4E0',
    warningText: '#7A4A00',
    infoBg: '#EAF2F8',
    infoText: '#1D4E6E',
    dangerBg: '#FCE8E6',
    danger: '#B3261E',
    grey: '#8A9097',
    greyBg: '#EEEEEE',
    header: '#FFFFFF',
  },
  // A — «Salvia»: chiaro e pulito, verde più profondo, schede con ombra leggera, icone a linea.
  A: {
    background: '#F3F5F3',
    card: '#FFFFFF',
    text: '#17201B',
    muted: '#56625B',
    border: '#DFE5E1',
    primary: '#245A45',
    primaryText: '#FFFFFF',
    primarySoft: '#E3EEE8',
    warningBg: '#FFF3DA',
    warningText: '#6E4300',
    infoBg: '#E7F0F6',
    infoText: '#1A4A69',
    dangerBg: '#FCE7E5',
    danger: '#B3261E',
    grey: '#87918B',
    greyBg: '#EDF0EE',
    header: '#F3F5F3',
  },
  // B — «Blu e crema»: fondo caldo, colore principale blu petrolio (ben distinto dal verde del semaforo),
  // titoli in carattere arrotondato, icone piene quando la scheda è aperta.
  B: {
    background: '#F7F3EC',
    card: '#FFFFFF',
    text: '#1E2433',
    muted: '#5D6575',
    border: '#E7E0D4',
    primary: '#25577F',
    primaryText: '#FFFFFF',
    primarySoft: '#E3EDF6',
    warningBg: '#FFF1D9',
    warningText: '#6E4300',
    infoBg: '#E9EFF7',
    infoText: '#24476B',
    dangerBg: '#FCE7E5',
    danger: '#B3261E',
    grey: '#8B909A',
    greyBg: '#EFECE6',
    header: '#F7F3EC',
  },
} as const;

export const colors = { ...BASE[themeName], ...STATUS_COLORS };

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };
export const radius = themeName === 'attuale' ? 10 : themeName === 'A' ? 14 : 16;

/** Carattere dei titoli (null = quello del telefono). Il testo normale resta sempre quello del telefono. */
export const headingFont: string | null = themeName === 'B' ? 'Nunito_800ExtraBold' : null;
export const buttonFont: string | null = themeName === 'B' ? 'Nunito_700Bold' : null;

/** Icone della barra in basso. */
export const tabIconSet: 'emoji' | 'linea' | 'piene' = themeName === 'attuale' ? 'emoji' : themeName === 'A' ? 'linea' : 'piene';

/** Ombra leggera delle schede (versioni A e B al posto del bordo). */
export const cardShadow =
  themeName === 'attuale'
    ? null
    : {
        shadowColor: '#1B2A22',
        shadowOpacity: themeName === 'A' ? 0.07 : 0.06,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
      };
