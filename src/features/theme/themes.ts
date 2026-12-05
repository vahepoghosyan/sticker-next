export type ThemeUi = {
    /** Navbar / top panel background (--panel): the palette's last color. */
    panel: string;
    /** Readable text color on the panel (--panel-text). */
    panelText: string;
    /** Primary buttons and floating action buttons (--primary): the palette's first color. */
    primary: string;
    /** Hover state for primary buttons (--primary-hover). */
    primaryHover: string;
    /** Readable text/icon color on primary (--primary-text). */
    primaryText: string;
    /** Logo back square (--logo-1): the palette's 1st color. */
    logo1: string;
    /** Logo front, tilted square (--logo-2): the palette's 3rd color. */
    logo2: string;
    /** Browser / PWA status-bar color (<meta name="theme-color">); matches the navbar. */
    themeColor: string;
    /**
     * Page background/text forced by this theme. When null, the page follows the
     * system light/dark setting (the defaults in globals.css).
     */
    page: { background: string; foreground: string } | null;
};

export type Theme = {
    id: string;
    name: string;
    /** Palette that stickers take their color from (by index). */
    colors: readonly string[];
    /** App chrome colors, derived from the palette. */
    ui: ThemeUi;
};

function hexToRgb(hex: string): [number, number, number] {
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Black or white, whichever reads better on the given background. */
function readableTextOn(hex: string): string {
    const [r, g, b] = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#000000" : "#ffffff";
}

function darken(hex: string, amount: number): string {
    return (
        "#" +
        hexToRgb(hex)
            .map((c) =>
                Math.round(c * (1 - amount))
                    .toString(16)
                    .padStart(2, "0")
            )
            .join("")
    );
}

function defineTheme(
    id: string,
    name: string,
    colors: readonly string[],
    page: ThemeUi["page"] = null
): Theme {
    const panel = colors[colors.length - 1];
    const primary = colors[0];
    return {
        id,
        name,
        colors,
        ui: {
            panel,
            panelText: readableTextOn(panel),
            primary,
            primaryHover: darken(primary, 0.15),
            primaryText: readableTextOn(primary),
            logo1: colors[0],
            logo2: colors[2],
            themeColor: panel,
            page,
        },
    };
}

export const themes: Theme[] = [
    defineTheme("sweet-light", "Sweet Light", [
        "#89865b",
        "#97bdc4",
        "#f8fad1",
        "#f298b6",
        "#833ea1",
    ]),
    defineTheme(
        "sticky-bridges",
        "Sticky Bridges",
        ["#96b7a5", "#5d727b", "#404757", "#32314c", "#1f1934"],
        {
            // Always light, even in system dark mode: a pale tint of the palette's sage.
            background: "#eef3f0",
            foreground: "#1f1934",
        }
    ),
    defineTheme("sticky-notes", "Sticky Notes", [
        "#ff7eb9",
        "#ff65a3",
        "#7afcff",
        "#feff9c",
        "#fff740",
    ]),
    defineTheme("enchanted-dusk-velvet", "Enchanted Dusk Velvet", [
        "#4a382c",
        "#b89375",
        "#94a09f",
        "#6c8592",
        "#d98a4e",
    ]),
    defineTheme("favourite-jewels", "Favourite Jewels", [
        "#9b2e3e",
        "#ffae42",
        "#00674f",
        "#082567",
        "#4c2673",
    ]),
];

export const DEFAULT_THEME_ID = "sticky-notes";

export function getTheme(id: string): Theme {
    return themes.find((t) => t.id === id) ?? themes.find((t) => t.id === DEFAULT_THEME_ID)!;
}

export const THEME_STORAGE_KEY = "sticker-theme";

/**
 * Stickers use the first 4 colors of a theme's palette; the 5th (last) is
 * reserved for the navbar, so a sticker never blends into it. A sticker stores
 * an index 0-3 into those colors.
 */
export const STICKER_COLOR_COUNT = 4;

export function isValidColorIndex(value: unknown): value is number {
    return (
        Number.isInteger(value) && (value as number) >= 0 && (value as number) < STICKER_COLOR_COUNT
    );
}

/** A random sticker color index, never equal to `exclude` (the previous sticker's). */
export function randomColorIndex(exclude?: number): number {
    if (!isValidColorIndex(exclude)) return Math.floor(Math.random() * STICKER_COLOR_COUNT);
    // Pick from the other STICKER_COLOR_COUNT - 1 slots, skipping over `exclude`.
    const index = Math.floor(Math.random() * (STICKER_COLOR_COUNT - 1));
    return index >= exclude ? index + 1 : index;
}

/** The display color for a sticker's color index under the given theme. */
export function getThemeColor(themeId: string, colorIndex: number): string {
    const { colors } = getTheme(themeId);
    return colors[isValidColorIndex(colorIndex) ? colorIndex : 0];
}

/**
 * Maps a legacy hex color (from before stickers stored an index) to its slot in
 * whichever theme palette contains it; anything else (including a palette's
 * navbar color) gets a random slot.
 */
export function colorIndexFromHex(hex: unknown): number {
    if (typeof hex === "string") {
        const needle = hex.toLowerCase();
        for (const theme of themes) {
            const index = theme.colors
                .slice(0, STICKER_COLOR_COUNT)
                .findIndex((c) => c.toLowerCase() === needle);
            if (index !== -1) return index;
        }
    }
    return randomColorIndex();
}
