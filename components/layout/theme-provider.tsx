/**
 * @fileoverview Theme provider component that manages dark/light/system themes.
 * Reads preference from Zustand user store and applies data-theme attribute.
 */

'use client';

import { useEffect, ReactNode } from 'react';
import { useUserStore } from '@/lib/store';

interface ThemeProviderProps {
    children: ReactNode;
}

/** Provides theme context to the entire application */
export function ThemeProvider({ children }: ThemeProviderProps) {
    const profile = useUserStore(s => s.profile);
    const theme = profile?.preferences?.theme || 'dark';

    useEffect(() => {
        const applyTheme = (mode: 'light' | 'dark') => {
            const root = document.documentElement;
            const body = document.body;

            root.setAttribute('data-theme', mode);

            if (mode === 'dark') {
                root.classList.add('dark');
                root.classList.remove('light');
                body.classList.add('dark');
                body.classList.remove('light');
            } else {
                root.classList.add('light');
                root.classList.remove('dark');
                body.classList.add('light');
                body.classList.remove('dark');
            }
            root.style.colorScheme = mode;
        };

        if (theme === 'system') {
            const mq = window.matchMedia('(prefers-color-scheme: dark)');
            applyTheme(mq.matches ? 'dark' : 'light');

            const handler = (e: MediaQueryListEvent) => {
                applyTheme(e.matches ? 'dark' : 'light');
            };
            mq.addEventListener('change', handler);
            return () => mq.removeEventListener('change', handler);
        } else {
            applyTheme(theme);
        }
    }, [theme]);

    return <>{children}</>;
}
