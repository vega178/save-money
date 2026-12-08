import { createTheme } from "@mui/material/styles";
import typography from "./Typography";
import { shadows } from "./Shadows";

// Pawnwise palette: ink green, board green, ivory, sand, coin gold.
export const INK = '#0E2F2A';
export const IVORY = '#F7F2E6';
export const GOLD = '#F2B632';

// Shared shades. Both modes use the same names, so `grey.100`, `primary.light`, `divider` and
// friends resolve to the right colour without components knowing which mode is on.
const light = {
  mode: 'light',
  primary: { main: '#1F5C4D', light: '#E3EFEA', dark: INK, contrastText: IVORY },
  secondary: { main: GOLD, light: '#FDF3D8', dark: '#C98F0A', contrastText: INK },
  success: { main: '#228660', light: '#E3F4EC', dark: '#1A6B4C', contrastText: '#ffffff' },
  info: { main: '#367893', light: '#E6F1F6', dark: '#2D6580', contrastText: '#ffffff' },
  error: { main: '#C4492F', light: '#FBE9E5', dark: '#A23A25', contrastText: '#ffffff' },
  warning: { main: GOLD, light: '#FDF3D8', dark: '#C98F0A', contrastText: INK },
  // Gold that is readable as text on the page background (plain gold is too pale on ivory).
  gold: { main: GOLD, text: '#8A5F00' },
  // The dark green "board" surface used for feature cards; the same in both modes.
  board: { main: '#1F5C4D', contrastText: IVORY },
  purple: { A50: '#E3EFEA', A100: '#1F5C4D', A200: '#2A6E5C' },
  grey: { 100: '#F3EEDD', 200: '#EDE6D2', 300: '#E3DBC6', 400: '#7C8C86', 500: '#5E726C', 600: INK },
  text: { primary: INK, secondary: '#3F544E' },
  background: { default: IVORY, paper: '#FFFFFF' },
  action: { disabledBackground: 'rgba(14,47,42,0.12)', hoverOpacity: 0.02, hover: '#F3EEDD' },
  divider: '#E3DBC6',
};

const dark = {
  mode: 'dark',
  primary: { main: '#7CC4AC', light: '#1D4A40', dark: '#1F5C4D', contrastText: INK },
  secondary: { main: GOLD, light: '#3A3419', dark: '#F5C85C', contrastText: INK },
  success: { main: '#5CC495', light: '#16402F', dark: '#86D8B2', contrastText: INK },
  info: { main: '#7DBAD4', light: '#173B47', dark: '#A3D0E3', contrastText: INK },
  error: { main: '#F0907A', light: '#4A231B', dark: '#F5B1A1', contrastText: INK },
  warning: { main: GOLD, light: '#3A3419', dark: '#F5C85C', contrastText: INK },
  gold: { main: GOLD, text: GOLD },
  board: { main: '#1F5C4D', contrastText: IVORY },
  purple: { A50: '#1D4A40', A100: '#7CC4AC', A200: '#9AD3C0' },
  grey: { 100: '#16403A', 200: '#1E4A43', 300: '#2B5A51', 400: '#8FA39C', 500: '#A9B8B2', 600: IVORY },
  text: { primary: IVORY, secondary: '#BAC7C0' },
  background: { default: '#0B2420', paper: '#12352F' },
  action: {
    active: 'rgba(247,242,230,0.7)',
    disabled: 'rgba(247,242,230,0.38)',
    disabledBackground: 'rgba(247,242,230,0.12)',
    hoverOpacity: 0.06,
    hover: 'rgba(247,242,230,0.06)',
    selected: 'rgba(247,242,230,0.12)',
  },
  divider: 'rgba(247,242,230,0.14)',
};

export const buildTheme = (mode = 'light') => {
  const palette = mode === 'dark' ? dark : light;
  const isDark = mode === 'dark';
  return createTheme({
    direction: 'ltr',
    palette,
    shape: { borderRadius: 12 },
    typography,
    shadows,
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: palette.background.default },
          // A visible keyboard focus ring for links and buttons (MUI's ripple alone is too faint).
          'a:focus-visible, button:focus-visible, .MuiButtonBase-root.Mui-focusVisible': {
            outline: `3px solid ${palette.primary.main}`,
            outlineOffset: '2px',
          },
        },
      },
      MuiTypography: {
        defaultProps: {
          // MUI renders subtitles as <h6> by default, which adds stray headings to every page's outline.
          variantMapping: { subtitle1: 'p', subtitle2: 'p' },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { textTransform: 'none', fontWeight: 600, borderRadius: 12, boxShadow: 'none' },
          containedPrimary: { '&:hover': { backgroundColor: isDark ? '#A3D8C6' : INK } },
          containedSecondary: { '&:hover': { backgroundColor: isDark ? '#F5C85C' : '#C98F0A' } },
        },
      },
      MuiPaper: {
        // MUI lightens dark-mode paper with a gradient overlay per elevation; the palette already sets it.
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        styleOverrides: {
          root: { borderRadius: 16, border: `1px solid ${isDark ? palette.divider : '#E3DBC6'}` },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: { borderBottom: `1px solid ${isDark ? palette.divider : '#E3DBC6'}` },
        },
      },
      // In dark mode MUI darkens the alert colour by 90%, which turns gold alerts nearly black.
      // Use the palette's tinted `light` shades instead, as light mode does.
      MuiAlert: isDark
        ? {
            styleOverrides: ['success', 'info', 'warning', 'error'].reduce(
              (acc, c) => ({
                ...acc,
                [`standard${c[0].toUpperCase()}${c.slice(1)}`]: {
                  backgroundColor: palette[c].light,
                  color: palette.text.primary,
                  '& .MuiAlert-icon': { color: palette[c].main },
                },
              }),
              {},
            ),
          }
        : {},
      MuiTableCell: {
        styleOverrides: {
          head: { backgroundColor: palette.grey[100] },
        },
      },
    },
  });
};

export const baselightTheme = buildTheme('light');
export const basedarkTheme = buildTheme('dark');
