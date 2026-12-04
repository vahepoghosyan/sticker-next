import type { UserSettings } from "@/types/settings";
import { useThemeStore } from "./store";
import { themes } from "./themes";

/**
 * The theme is saved per user on the server (user_settings) so it follows the
 * account across browsers and devices. The local copy in the theme store keeps
 * first paint instant; the server copy wins once it has loaded.
 */
export async function loadThemeFromSettings(): Promise<void> {
    try {
        const res = await fetch("/api/settings");
        if (!res.ok) return;
        const { themeId } = (await res.json()) as UserSettings;
        if (themes.some((t) => t.id === themeId) && useThemeStore.getState().themeId !== themeId) {
            useThemeStore.getState().setTheme(themeId);
        }
    } catch {
        // offline: keep the locally saved theme
    }
}

/** Applies the theme right away and saves it to the user's settings. */
export async function selectTheme(themeId: string): Promise<boolean> {
    useThemeStore.getState().setTheme(themeId);
    try {
        const res = await fetch("/api/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ themeId }),
        });
        return res.ok;
    } catch {
        return false;
    }
}
