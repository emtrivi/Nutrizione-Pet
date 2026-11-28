// Colori e misure dell'app.
//
// Estetica «Blu e crema» (scelta il 28/11/2026, versione 0.10.1): fondo crema caldo, colore principale blu
// petrolio, titoli in carattere arrotondato (Nunito), schede con ombra leggera, icone arrotondate nella barra
// in basso. Il blu è stato scelto ben distinto sia dal verde del semaforo sia dal viola «da verificare»,
// anche per chi distingue male i colori (test in src/ui/__tests__/theme.test.ts).
// I colori del semaforo (verde, arancione, rosso) e il viola «da verificare» NON cambiano con l'estetica.

/** Colori del semaforo e «da verificare»: uguali a prima (non toccare per l'estetica). */
export const STATUS_COLORS = {
  green: '#2E7D32',
  orange: '#C26A00',
  red: '#B3261E',
  violet: '#7B3FA0',
  violetBg: '#F1E8F7',
} as const;

export const colors = {
  background: '#F7F3EC',
  card: '#FFFFFF',
  text: '#1E2433',
  muted: '#5D6575',
  border: '#E7E0D4',
  primary: '#204B66',
  primaryText: '#FFFFFF',
  primarySoft: '#E2ECF3',
  warningBg: '#FFF1D9',
  warningText: '#6E4300',
  infoBg: '#E9EFF5',
  infoText: '#1E465F',
  dangerBg: '#FCE7E5',
  danger: '#B3261E',
  grey: '#8B909A',
  greyBg: '#EFECE6',
  header: '#F7F3EC',
  ...STATUS_COLORS,
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };
export const radius = 16;

/** Carattere dei titoli e dei pulsanti. Il testo normale resta quello del telefono. */
export const headingFont = 'Nunito_800ExtraBold';
export const buttonFont = 'Nunito_700Bold';

/** Ombra leggera delle schede (al posto del bordo). */
export const cardShadow = {
  shadowColor: '#1B2A22',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};
