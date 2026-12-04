import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { auth } from "@/lib/auth";
import { DEFAULT_THEME_ID, themes } from "@/features/theme/themes";
import { eq } from "drizzle-orm";
import type { UserSettings } from "@/types/settings";

export async function GET() {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const [row] = await db
            .select()
            .from(userSettings)
            .where(eq(userSettings.userIdn, session.user.id));

        const settings: UserSettings = { themeId: row?.themeId ?? DEFAULT_THEME_ID };
        return Response.json(settings);
    } catch {
        return Response.json({ error: "Failed to fetch settings" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const themeId = body?.themeId;

    if (typeof themeId !== "string" || !themes.some((t) => t.id === themeId)) {
        return Response.json({ error: "Unknown theme" }, { status: 400 });
    }

    try {
        const [row] = await db
            .insert(userSettings)
            .values({ userIdn: session.user.id, themeId })
            .onConflictDoUpdate({ target: userSettings.userIdn, set: { themeId, updatedAt: new Date() } })
            .returning();

        const settings: UserSettings = { themeId: row.themeId };
        return Response.json(settings);
    } catch {
        return Response.json({ error: "Failed to save settings" }, { status: 500 });
    }
}
