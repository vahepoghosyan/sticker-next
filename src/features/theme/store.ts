import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getThemeColor, DEFAULT_THEME_ID, THEME_STORAGE_KEY } from "./themes";

type ThemeStore = {
    themeId: string;
    setTheme: (id: string) => void;
};

export const useThemeStore = create<ThemeStore>()(
    persist(
        (set) => ({
            themeId: DEFAULT_THEME_ID,
            setTheme: (id) => set({ themeId: id }),
        }),
        { name: THEME_STORAGE_KEY }
    )
);

/** The current theme's color for a sticker's color index; re-renders on theme change. */
export function useStickerColor(colorIndex: number): string {
    return useThemeStore((s) => getThemeColor(s.themeId, colorIndex));
}
