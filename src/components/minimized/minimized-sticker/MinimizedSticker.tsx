import { type Note } from "@/types/sticker";
import { useStickerStore } from "@/features/stickers/store";
import { useShallow } from "zustand/react/shallow";
import { useState, useEffect, useRef, type CSSProperties } from "react";
import { getTextColor } from "@/lib/utils";
import { useStickerColor } from "@/features/theme/store";

const ANIMATION_DURATION = 100;

function MinimizedNote(sticker: Note & { style?: CSSProperties }) {
    const { id, title, colorIndex, style } = sticker;
    const color = useStickerColor(colorIndex);
    const headerTextColor = getTextColor(color);
    const [isAppearing, setIsAppearing] = useState(true);
    const [isClosing, setIsClosing] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setIsAppearing(false));
        return () => {
            cancelAnimationFrame(frame);
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const { stickers, updateSticker, removeSticker } = useStickerStore(
        useShallow((s) => ({
            stickers: s.stickers,
            updateSticker: s.updateSticker,
            removeSticker: s.removeSticker,
        }))
    );

    const handleMaximize = () => {
        setIsClosing(true);
        const highestZIndex = Math.max(0, ...Object.values(stickers).map((s) => s.zIndex));
        timerRef.current = setTimeout(
            () => updateSticker(id, { isMinimized: "false", zIndex: highestZIndex + 1 }),
            ANIMATION_DURATION
        );
    };

    const handleRemoveNote = (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        setIsClosing(true);
        timerRef.current = setTimeout(() => removeSticker(id), ANIMATION_DURATION);
    };

    return (
        <div
            className={`overflow-hidden flex items-center py-1 rounded-t cursor-pointer shadow-[0_0_12px_#301e42] transition-[width] duration-100 ${isAppearing || isClosing ? "w-0" : "w-37.5"}`}
            style={{ ...style, backgroundColor: color, color: headerTextColor }}
            onClick={handleMaximize}
        >
            <div className="shrink-0 panel-buttons relative z-10 pl-2.5 flex items-center font-size-0">
                <button
                    className="mr-1.5 w-3 h-3 bg-(--removeNote) rounded-full cursor-pointer relative before:absolute before:top-1/2 before:-translate-y-1/2 before:left-[50%] before:-translate-x-1/2 before:w-2 before:h-0.5 before:bg-black before:opacity-0 before:transition-opacity before:rotate-45 after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[50%] after:-translate-x-1/2 after:w-0.5 after:h-2 after:bg-black after:opacity-0 after:transition-opacity after:rotate-45 hover:before:opacity-100 hover:after:opacity-100"
                    onClick={handleRemoveNote}
                />
            </div>
            <strong className="truncate">{title}</strong>
        </div>
    );
}

export default MinimizedNote;
