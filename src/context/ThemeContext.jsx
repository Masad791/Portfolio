import React, { createContext, useContext, useEffect, useState } from 'react';

export const LIQUID_METAL_PALETTE = {
  dark: ['#f1ede4', '#d9d3c7', '#a8a296', '#e2ddd2', '#faf8f3'],
  light: ['#1d1c1a', '#4a4741', '#6e6a62', '#2b2a27', '#3a3833'],
};

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.style.backgroundColor = '#1e1d1b';
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.style.backgroundColor = '#f1ede4';
      localStorage.setItem('theme', 'light');
    }

    // Enable smooth transitions after initial paint to prevent reload color flash
    const timer = setTimeout(() => {
      document.body.classList.add('theme-ready');
    }, 100);

    return () => clearTimeout(timer);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
