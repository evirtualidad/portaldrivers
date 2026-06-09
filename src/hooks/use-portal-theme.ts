"use client";

import { useEffect, useState } from "react";

type PortalTheme = "light" | "dark";
type ThemeScope = "candidate" | "portal";

export function usePortalTheme(scope: ThemeScope) {
  const storageKey = `${scope}-theme`;
  const darkClass = `${scope}-dark`;
  const lightClass = `${scope}-light`;
  const [theme, setTheme] = useState<PortalTheme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const frame = window.requestAnimationFrame(() => {
      const stored = window.localStorage.getItem(storageKey);
      const initialTheme: PortalTheme = stored === "dark" ? "dark" : "light";

      setTheme(initialTheme);
      setReady(true);
      root.classList.add(initialTheme === "dark" ? darkClass : lightClass);
      root.classList.remove(initialTheme === "dark" ? lightClass : darkClass);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      root.classList.remove(darkClass, lightClass);
    };
  }, [darkClass, lightClass, storageKey]);

  function toggleTheme() {
    const nextTheme: PortalTheme = theme === "light" ? "dark" : "light";
    const root = document.documentElement;

    setTheme(nextTheme);
    window.localStorage.setItem(storageKey, nextTheme);
    root.classList.add(nextTheme === "dark" ? darkClass : lightClass);
    root.classList.remove(nextTheme === "dark" ? lightClass : darkClass);
  }

  return { ready, theme, toggleTheme };
}
