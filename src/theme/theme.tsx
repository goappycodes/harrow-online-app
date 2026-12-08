import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useStore } from '@/state/store';
import { dark, light, Palette, sepia } from './tokens';

const ThemeContext = createContext<Palette>(light);

/** The app-wide palette: the reader's choice (More > Dark mode), else the phone's setting. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const { theme } = useStore();
  const palette = useMemo(() => {
    const isDark = theme === 'dark' || (theme === 'auto' && scheme === 'dark');
    return isDark ? dark : light;
  }, [theme, scheme]);
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

/** A different palette for part of the tree (the article reader's Sepia and Dark pages). */
export function PaletteOverride({ page, children }: { page: 'auto' | 'sepia' | 'dark'; children: React.ReactNode }) {
  const base = useContext(ThemeContext);
  const value = page === 'sepia' ? sepia : page === 'dark' ? dark : base;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
