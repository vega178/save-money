import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { baselightTheme, basedarkTheme } from './DefaultColors';

const STORAGE_KEY = 'pawnwise-color-mode';
export const COLOR_PREFERENCES = ['light', 'dark', 'system'];

const ColorModeContext = createContext({ mode: 'light', preference: 'system', setPreference: () => {} });

const DARK_QUERY = '(prefers-color-scheme: dark)';
const systemMode = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';

/** The saved choice: light, dark, or system (follow the device). Nothing saved means system. */
const savedPreference = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (COLOR_PREFERENCES.includes(saved)) return saved;
  } catch (e) {
    // localStorage can be blocked (private mode, strict settings); fall back to the system.
  }
  return 'system';
};

export const ColorModeProvider = ({ children }) => {
  const [preference, setPreferenceState] = useState(savedPreference);
  const [system, setSystem] = useState(systemMode);

  // Keep following the device while "system" is chosen, e.g. when the OS switches at sunset.
  useEffect(() => {
    if (preference !== 'system' || !window.matchMedia) return undefined;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (e) => setSystem(e.matches ? 'dark' : 'light');
    setSystem(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [preference]);

  const setPreference = useCallback((next) => {
    if (!COLOR_PREFERENCES.includes(next)) return;
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      // Not saved; the choice still applies until the page is reloaded.
    }
  }, []);

  const mode = preference === 'system' ? system : preference;
  const value = useMemo(() => ({ mode, preference, setPreference }), [mode, preference, setPreference]);
  const theme = mode === 'dark' ? basedarkTheme : baselightTheme;

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};

export const useColorMode = () => useContext(ColorModeContext);
