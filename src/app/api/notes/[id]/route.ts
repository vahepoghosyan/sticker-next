import { db } from "@/db";
import { notes } from "@/db/schema";
import { auth } from "@/lib/auth";
import { broadcastRemove, broadcastUpdate } from "@/server/realtime";
import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { isValidColorIndex } from "@/features/theme/themes";

export async function PATCH(
    request: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const body = (await request.json()) as Record<string, unknown>;

    const updates: Partial<typeof notes.$inferInsert> = {};

    if (typeof body.title === "string") updates.title = body.title;
    if (typeof body.content === "string") updates.content = body.content;
    if (isValidColorIndex(body.colorIndex)) updates.colorIndex = body.colorIndex;
    if (typeof body.positionX === "number") updates.positionX = body.positionX;
    if (typeof body.positionY === "number") updates.positionY = body.positionY;
    if (typeof body.zIndex === "number") updates.zIndex = body.zIndex;

    if (typeof body.isMinimized === "boolean") {
        updates.isMinimized = body.isMinimized ? "true" : "false";
    } else if (body.isMinimized === "true" || body.isMinimized === "false") {
        updates.isMinimized = body.isMinimized;
    }

    if (typeof body.isInSideMenu === "boolean") {
        updates.isInSideMenu = body.isInSideMenu ? "true" : "false";
    } else if (body.isInSideMenu === "true" || body.isInSideMenu === "false") {
        updates.isInSideMenu = body.isInSideMenu;
    }

    if (typeof body.isShared === "boolean") {
        updates.isShared = body.isShared ? "true" : "false";
    } else if (body.isShared === "true" || body.isShared === "false") {
        updates.isShared = body.isShared;
    }

    if (Object.keys(updates).length === 0) {
        return Response.json({ error: "No valid fields to update" }, { status: 400 });
    }

    const [updated] = await db
        .update(notes)
        .set(updates)
        .where(and(eq(notes.id, id), eq(notes.userIdn, session.user.id)))
        .returning();

    if (!updated) {
        return Response.json({ error: "Not found" }, { status: 404 });
    }

    const clientId = typeof body.clientId === "string" ? body.clientId : undefined;
    broadcastUpdate(session.user.id, { id, ...updates }, clientId);

    return Response.json(updated);
}

export async function DELETE(
    request: NextRequest,
    ctx: { params: Promise<{ id: string }> }
) {
    const session = await auth();

    if (!session?.user) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const [deleted] = await db
        .delete(notes)
        .where(and(eq(notes.id, id), eq(notes.userIdn, session.user.id)))
        .returning();

    if (!deleted) {
        return Response.json({ error: "Not found" }, { status: 404 });
    }

    const clientId = request.nextUrl.searchParams.get("clientId") ?? undefined;
    broadcastRemove(session.user.id, id, clientId);

    return Response.json({ success: true });
}
