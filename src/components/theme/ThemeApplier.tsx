"use client";

import { useEffect } from "react";
import { useThemeStore } from "@/features/theme/store";
import { getTheme, themes, THEME_STORAGE_KEY, DEFAULT_THEME_ID, type ThemeUi } from "@/features/theme/themes";

function applyThemeUi(ui: ThemeUi) {
    const root = document.documentElement.style;
    root.setProperty("--panel", ui.panel);
    root.setProperty("--primary", ui.primary);
    root.setProperty("--primary-hover", ui.primaryHover);
    root.setProperty("--panel-text", ui.panelText);
    root.setProperty("--primary-text", ui.primaryText);
    root.setProperty("--logo-1", ui.logo1);
    root.setProperty("--logo-2", ui.logo2);
    if (ui.page) {
        root.setProperty("--background", ui.page.background);
        root.setProperty("--foreground", ui.page.foreground);
    } else {
        // Fall back to globals.css, which follows the system light/dark setting.
        root.removeProperty("--background");
        root.removeProperty("--foreground");
    }

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
    }
    meta.content = ui.themeColor;
}

/** Keeps the app chrome (navbar, buttons, browser bar) in sync with the selected theme. */
export default function ThemeApplier() {
    const themeId = useThemeStore((s) => s.themeId);

    useEffect(() => {
        applyThemeUi(getTheme(themeId).ui);
    }, [themeId]);

    return null;
}

/**
 * Runs before first paint: reads the persisted theme from localStorage and sets
 * the CSS variables, so a reload doesn't flash the default colors first.
 */
const uiById = Object.fromEntries(themes.map((t) => [t.id, t.ui]));
export const themeInitScript = `(function(){try{
var m=${JSON.stringify(uiById)};
var id=${JSON.stringify(DEFAULT_THEME_ID)};
var raw=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
if(raw){var p=JSON.parse(raw);if(p&&p.state&&m[p.state.themeId])id=p.state.themeId;}
var u=m[id],s=document.documentElement.style;
s.setProperty("--panel",u.panel);
s.setProperty("--primary",u.primary);
s.setProperty("--primary-hover",u.primaryHover);
s.setProperty("--panel-text",u.panelText);
s.setProperty("--primary-text",u.primaryText);
s.setProperty("--logo-1",u.logo1);
s.setProperty("--logo-2",u.logo2);
if(u.page){s.setProperty("--background",u.page.background);s.setProperty("--foreground",u.page.foreground);}
}catch(e){}})();`;
