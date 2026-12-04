/**
 * One-off migration: notes.color (hex) -> notes.color_index (0-4).
 *
 * Run this BEFORE `drizzle-kit push` on any database that still has the old
 * `color` column, otherwise push drops the column and every sticker's color
 * is lost. Safe to run more than once.
 *
 *   pnpm db:migrate-color-index
 *
 * A hex found among any theme's sticker colors (the first 4) keeps its slot;
 * anything else (e.g. the old #ffffff default) gets a random slot 0-3. On a
 * database already migrated, it moves any sticker on slot 4 to a random 0-3.
 */
import postgres from "postgres";
import { themes, STICKER_COLOR_COUNT } from "../src/features/theme/themes";

const url = process.env.DATABASE_URL;
if (!url) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
}

const sql = postgres(url);

const hexToIndex = new Map<string, number>();
for (const theme of themes) {
    // Only the first STICKER_COLOR_COUNT colors are sticker colors; the last is the navbar's.
    theme.colors.slice(0, STICKER_COLOR_COUNT).forEach((hex, index) => {
        if (!hexToIndex.has(hex.toLowerCase())) hexToIndex.set(hex.toLowerCase(), index);
    });
}

try {
    await sql.begin(async (tx) => {
        await tx`ALTER TABLE notes ADD COLUMN IF NOT EXISTS color_index integer NOT NULL DEFAULT 0`;

        const [{ exists }] = await tx`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_name = 'notes' AND column_name = 'color'
            ) AS exists`;

        if (!exists) {
            // Already migrated: just move any sticker off the navbar color slot.
            const fixed = await tx`
                UPDATE notes SET color_index = floor(random() * ${STICKER_COLOR_COUNT})::int
                WHERE color_index < 0 OR color_index >= ${STICKER_COLOR_COUNT}`;
            console.log(`notes.color already gone; re-colored ${fixed.count} sticker(s) using the navbar color.`);
            return;
        }

        let matched = 0;
        for (const [hex, index] of hexToIndex) {
            const rows = await tx`UPDATE notes SET color_index = ${index} WHERE lower(color) = ${hex}`;
            matched += rows.count;
        }

        const placeholders = [...hexToIndex.keys()];
        const random = await tx`
            UPDATE notes SET color_index = floor(random() * ${STICKER_COLOR_COUNT})::int
            WHERE color IS NULL OR lower(color) NOT IN ${tx(placeholders)}`;

        await tx`ALTER TABLE notes DROP COLUMN color`;

        console.log(`Backfilled color_index: ${matched} matched a palette, ${random.count} assigned randomly.`);
        console.log("Dropped notes.color.");
    });
} finally {
    await sql.end();
}
