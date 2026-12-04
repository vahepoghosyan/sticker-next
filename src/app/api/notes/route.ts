import { db } from "@/db";
import { notes } from "@/db/schema";
import { auth } from "@/lib/auth";
import { broadcastCreate } from "@/server/realtime";
import { eq } from "drizzle-orm";
import { colorIndexFromHex, isValidColorIndex, randomColorIndex } from "@/features/theme/themes";

export async function GET() {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const all = await db.select().from(notes).where(eq(notes.userIdn, session.user.id));
        return Response.json(all);
    } catch {
        return Response.json({ error: "Failed to fetch notes" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();

        const [note] = await db
            .insert(notes)
            .values({
                ...(typeof body.id === "string" ? { id: body.id } : {}),
                userIdn: session.user.id,
                title: body.title ?? "New Sticker",
                content: body.content ?? "",
                // Older clients (or offline creates queued before the update) still send a hex `color`.
                colorIndex: isValidColorIndex(body.colorIndex)
                    ? body.colorIndex
                    : typeof body.color === "string"
                      ? colorIndexFromHex(body.color)
                      : randomColorIndex(),
                positionX: body.positionX ?? 0,
                positionY: body.positionY ?? 0,
                zIndex: body.zIndex ?? 0,
            })
            .onConflictDoNothing()
            .returning();

        if (!note) {
            return Response.json({ error: "Note already exists" }, { status: 409 });
        }

        const clientId = typeof body.clientId === "string" ? body.clientId : undefined;
        broadcastCreate(
            session.user.id,
            {
                id: note.id,
                title: note.title,
                content: note.content,
                colorIndex: note.colorIndex,
                isMinimized: note.isMinimized,
                isInSideMenu: note.isInSideMenu,
                isShared: note.isShared,
                positionX: note.positionX,
                positionY: note.positionY,
                zIndex: note.zIndex,
            },
            clientId
        );

        return Response.json(note, { status: 201 });
    } catch {
        return Response.json({ error: "Failed to create note" }, { status: 500 });
    }
}
