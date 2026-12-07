"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoon, faSun } from "@fortawesome/free-solid-svg-icons";

const THEME_KEY = "codestart-theme";

type ThemeName = "light" | "dark";

function currentTheme(): ThemeName {
  const stored = document.documentElement.getAttribute("data-theme");
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme: ThemeName) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
}

export function ThemeSwitch() {
  const [theme, setTheme] = useState<ThemeName>("light");

  useEffect(() => {
    setTheme(currentTheme());
  }, []);

  function toggle() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  }

  const dark = theme === "dark";

  return (
    <button type="button" className="btn btn-ghost btn-sm btn-square" aria-label={dark ? "Use light theme" : "Use dark theme"} onClick={toggle}>
      <FontAwesomeIcon icon={dark ? faSun : faMoon} />
    </button>
  );
}
