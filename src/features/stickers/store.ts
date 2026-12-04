import { create } from "zustand";
import { type Note } from "@/types/sticker";
import { colorIndexFromHex, isValidColorIndex, randomColorIndex } from "@/features/theme/themes";
import {
    getAllStickers,
    getQueue,
    putSticker,
    deleteStickerRecord,
    replaceAllStickers,
} from "./offline-db";
import { queueCreate, queueUpdate, queueDelete, flushQueue, hasPendingSync } from "./sync";
import { initRealtimeSync } from "@/features/realtime/client";

/**
 * Stickers cached in IndexedDB before color indexes existed still carry a hex
 * `color`; convert them so they follow the theme like everything else.
 */
function normalizeNote(note: Note & { color?: unknown }): Note {
    if (isValidColorIndex(note.colorIndex)) return note;
    const { color, ...rest } = note;
    return { ...rest, colorIndex: colorIndexFromHex(color) };
}

const LAST_COLOR_KEY = "sticker-last-color-index";

/** Picks a color for a new sticker that differs from the previous new sticker's. */
function nextColorIndex(): number {
    let previous: number | undefined;
    try {
        const stored = Number(localStorage.getItem(LAST_COLOR_KEY));
        if (isValidColorIndex(stored)) previous = stored;
    } catch {
        // storage unavailable: fall back to a plain random pick
    }
    const next = randomColorIndex(previous);
    try {
        localStorage.setItem(LAST_COLOR_KEY, String(next));
    } catch {
        // ignore
    }
    return next;
}

const flushDebounceTimers: Record<string, ReturnType<typeof setTimeout>> = {};
let realtimeInitialized = false;

export type Stickers = Record<string, Note>;

export type NewSticker = Pick<
    Note,
    "title" | "content" | "positionX" | "positionY" | "zIndex"
>;

type StickerStore = {
    stickers: Stickers;
    isLoading: boolean;
    isSyncing: boolean;
    addSticker: (sticker: NewSticker) => string;
    updateSticker: (id: string, updates: Partial<Omit<Note, "id">>) => void;
    removeSticker: (id: string) => void;
    fetchStickers: () => Promise<void>;
    syncNow: () => Promise<void>;
    applyRemoteCreate: (note: Note) => void;
    applyRemoteUpdate: (id: string, updates: Partial<Omit<Note, "id">>) => void;
    applyRemoteRemove: (id: string) => void;
};

async function refreshSyncStatus(set: (partial: Partial<StickerStore>) => void) {
    set({ isSyncing: await hasPendingSync() });
}

function triggerFlush(set: (partial: Partial<StickerStore>) => void) {
    flushQueue().finally(() => refreshSyncStatus(set));
}

export const useStickerStore = create<StickerStore>((set, get) => ({
    stickers: {},
    isLoading: true,
    isSyncing: false,

    fetchStickers: async () => {
        // Only signed-in sessions ever call fetchStickers (Stickers.tsx only
        // mounts when authenticated), so this is a safe, one-time place to
        // open the realtime connection - unlike module load, which happens
        // even on the signed-out page since the bundle still includes it.
        if (typeof window !== "undefined" && !realtimeInitialized) {
            realtimeInitialized = true;
            initRealtimeSync({
                onCreate: (note) => {
                    useStickerStore.getState().applyRemoteCreate(note);
                },
                onUpdate: (payload) => {
                    const { id, ...updates } = payload;
                    useStickerStore.getState().applyRemoteUpdate(id, updates);
                },
                onRemove: (id) => {
                    useStickerStore.getState().applyRemoteRemove(id);
                },
            });
        }

        const local = await getAllStickers();
        if (local.length > 0) {
            set({
                stickers: Object.fromEntries(local.map((note) => [note.id, normalizeNote(note)])),
                isLoading: false,
            });
        }

        if (typeof navigator !== "undefined" && !navigator.onLine) {
            refreshSyncStatus(set);
            return;
        }

        try {
            const res = await fetch("/api/notes");
            if (res.ok) {
                const serverNotes: Note[] = await res.json();
                const pendingIds = new Set((await getQueue()).map((entry) => entry.id));

                const current = get().stickers;
                const merged: Stickers = {};

                for (const note of serverNotes) {
                    if (pendingIds.has(note.id)) {
                        // pending local change (or delete) takes precedence over the server
                        if (current[note.id]) merged[note.id] = current[note.id];
                    } else {
                        merged[note.id] = note;
                    }
                }
                for (const [id, note] of Object.entries(current)) {
                    // offline-created stickers not yet on the server
                    if (pendingIds.has(id) && !(id in merged)) merged[id] = note;
                }

                await replaceAllStickers(Object.values(merged));
                set({ stickers: merged });
            }
        } catch {
            // offline or network error: local snapshot already applied above
        } finally {
            set({ isLoading: false });
        }

        triggerFlush(set);
    },

    addSticker: (sticker: NewSticker) => {
        const id = crypto.randomUUID();
        const note: Note = {
            ...sticker,
            id,
            colorIndex: nextColorIndex(),
            isMinimized: "false",
            isInSideMenu: "false",
            isShared: "false",
        };

        set((state) => ({ stickers: { ...state.stickers, [id]: note } }));

        putSticker(note)
            .then(() => queueCreate(note))
            .then(() => triggerFlush(set));

        return id;
    },

    updateSticker: (id: string, updates: Partial<Omit<Note, "id">>) => {
        set((state) => {
            if (!state.stickers[id]) return state;
            return {
                stickers: {
                    ...state.stickers,
                    [id]: { ...state.stickers[id], ...updates },
                },
            };
        });

        const updated = get().stickers[id];
        if (!updated) return;

        const persisted = putSticker(updated).then(() => queueUpdate(id, updates));

        const isTextUpdate = "title" in updates || "content" in updates;
        if (isTextUpdate) {
            clearTimeout(flushDebounceTimers[id]);
            flushDebounceTimers[id] = setTimeout(() => {
                persisted.then(() => triggerFlush(set));
            }, 500);
        } else {
            persisted.then(() => triggerFlush(set));
        }
    },

    removeSticker: (id: string) => {
        set((state) => {
            const { [id]: _, ...rest } = state.stickers;
            return { stickers: rest };
        });

        clearTimeout(flushDebounceTimers[id]);
        delete flushDebounceTimers[id];

        deleteStickerRecord(id)
            .then(() => queueDelete(id))
            .then(() => triggerFlush(set));
    },

    syncNow: async () => {
        await flushQueue();
        await refreshSyncStatus(set);
    },

    // Applied when another of the user's own tabs/devices creates a
    // sticker; already persisted server-side, so this only writes local
    // state, never the sync queue. Guarded against the (defensive-only,
    // since clientId exclusion should already prevent it) case of the
    // creating tab somehow receiving its own echo.
    applyRemoteCreate: (note) => {
        if (get().stickers[note.id]) return;
        set((state) => ({ stickers: { ...state.stickers, [note.id]: note } }));
        putSticker(note);
    },

    // Applied when another of the user's own tabs/devices changes any
    // field (text, position, color, minimize, side menu, ...); the data is
    // already persisted server-side (this is just an echo), so it only
    // updates local state, never the sync queue.
    applyRemoteUpdate: (id, updates) => {
        set((state) => {
            if (!state.stickers[id]) return state;
            return {
                stickers: {
                    ...state.stickers,
                    [id]: { ...state.stickers[id], ...updates },
                },
            };
        });

        const updated = get().stickers[id];
        if (updated) putSticker(updated);
    },

    // Applied when another of the user's own tabs/devices deletes a
    // sticker; already persisted server-side, so this only clears local
    // state, never the sync queue.
    applyRemoteRemove: (id) => {
        set((state) => {
            const { [id]: _, ...rest } = state.stickers;
            return { stickers: rest };
        });

        clearTimeout(flushDebounceTimers[id]);
        delete flushDebounceTimers[id];

        deleteStickerRecord(id);
    },
}));

if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
        useStickerStore.getState().fetchStickers();
    });
}
