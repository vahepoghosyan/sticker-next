"use client";

import { useDraggable } from "@dnd-kit/react";
import { type StickerProps } from "@/types/sticker";
import { useState, useRef, useEffect, useCallback } from "react";
import StickerEditor from "./StickerEditor";
import { getTextColor } from "@/lib/utils";
import { useStickerColor } from "@/features/theme/store";

function Sticker({
    id,
    positionX,
    positionY,
    zIndex,
    title,
    content,
    colorIndex,
    layout,
    onActivate,
    onUpdate,
    onContentChange,
    onRemove,
    onMinimize,
    onMoveSideMenu,
    onShare,
    isShared,
    scrollRef,
}: StickerProps) {
    const isBoard = layout === "board";
    const color = useStickerColor(colorIndex);
    const headerTextColor = getTextColor(color);
    const [isTitleEditEnabled, setIsTitleEditEnabled] = useState<boolean>(false);
    const [isMinimizing, setIsMinimizing] = useState(false);
    const [isMovingSideMenu, setIsMovingSideMenu] = useState(false);
    const [isAppearing, setIsAppearing] = useState(true);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setIsAppearing(false));
        return () => cancelAnimationFrame(frame);
    }, []);

    const minimizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const moveSideMenuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleMinimizeClick = () => {
        setIsMinimizing(true);
        minimizeTimerRef.current = setTimeout(() => onMinimize(id)(), 300);
    };

    const handleMoveSideMenuClick = () => {
        setIsMovingSideMenu(true);
        moveSideMenuTimerRef.current = setTimeout(() => onMoveSideMenu(id)(), 300);
    };

    useEffect(() => {
        return () => {
            if (minimizeTimerRef.current) clearTimeout(minimizeTimerRef.current);
            if (moveSideMenuTimerRef.current) clearTimeout(moveSideMenuTimerRef.current);
        };
    }, []);

    const titleRef = useRef<HTMLInputElement | null>(null);
    const titleWrapperRef = useRef<HTMLDivElement | null>(null);
    const { ref, handleRef, isDragging } = useDraggable({
        id,
        data: { id },
    });

    const toggleEditingTitle = () => {
        setIsTitleEditEnabled((prev) => !prev);
    };

    const handleOutsideClick = useCallback((e: PointerEvent) => {
        if (titleWrapperRef.current && !titleWrapperRef.current.contains(e.target as Node)) {
            setIsTitleEditEnabled(false);
        }
    }, []);

    useEffect(() => {
        if (isTitleEditEnabled) {
            setTimeout(() => titleRef.current?.focus(), 0);
            document.addEventListener("pointerdown", handleOutsideClick);
        } else {
            document.removeEventListener("pointerdown", handleOutsideClick);
        }

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
        };
    }, [isTitleEditEnabled, handleOutsideClick]);

    return (
        <div
            ref={isBoard ? ref : scrollRef}
            className={`${isBoard ? "absolute z-1 h-100 w-100" : "relative w-full h-64"} overflow-hidden shadow-[0_0_12px_var(--sticker-color)] transition-[opacity,scale,translate] duration-300 ${isMinimizing || isMovingSideMenu || isAppearing ? "scale-75 opacity-0 translate-y-10" : ""}`}
            style={
                {
                    "--sticker-color": color,
                    ...(isBoard ? { left: positionX, top: positionY, zIndex } : {}),
                } as React.CSSProperties
            }
            onPointerDown={isBoard ? onActivate(id) : undefined}
        >
            <div
                className="relative flex items-center px-2.5 py-1.25"
                ref={titleWrapperRef}
                style={{ backgroundColor: color, color: headerTextColor }}
            >
                <div
                    className="panel-buttons relative z-10 flex items-center font-size-0"
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <button
                        className="mr-1.5 w-3 h-3 bg-(--removeNote) rounded-full cursor-pointer relative before:absolute before:top-1/2 before:-translate-y-1/2 before:left-[50%] before:-translate-x-1/2 before:w-2 before:h-0.5 before:bg-black before:opacity-0 before:transition-opacity before:rotate-45 after:absolute after:top-1/2 after:-translate-y-1/2 after:left-[50%] after:-translate-x-1/2 after:w-0.5 after:h-2 after:bg-black after:opacity-0 after:transition-opacity after:rotate-45 hover:before:opacity-100 hover:after:opacity-100"
                        onClick={onRemove(id)}
                    />
                    {isBoard && (
                        <button
                            className="mr-1.5 w-3 h-3 bg-(--minimize) rounded-full cursor-pointer relative before:absolute before:top-1/2 before:-translate-y-1/2 before:left-[50%] before:-translate-x-1/2 before:w-2 before:h-0.5 before:bg-black before:opacity-0 before:transition-opacity hover:before:opacity-100"
                            onClick={handleMinimizeClick}
                        />
                    )}
                    <button
                        className="mr-1.5 w-3 h-3 bg-(--moveLeftSide) rounded-full cursor-pointer relative before:absolute before:w-[5] before:h-0.5 before:left-[3] before:top-[4] before:rotate-[-45deg] before:bg-black  before:transition-opacity  after:absolute  after:h-0.5 after:w-[5] after:left-[3] after:bottom-[4] after:rotate-45 after:bg-black after:transition-opacity after:opacity-0 before:opacity-0 hover:before:opacity-100 hover:after:opacity-100"
                        onClick={handleMoveSideMenuClick}
                    />
                </div>
                {isBoard && (
                    <div
                        ref={handleRef}
                        className="absolute inset-0 cursor-grab active:cursor-grabbing"
                    />
                )}
                <div
                    className={`relative z-10 grow ${isTitleEditEnabled ? "" : "pointer-events-none"}`}
                >
                    <input
                        ref={titleRef}
                        value={title}
                        disabled={!isTitleEditEnabled}
                        className="bg-transparent w-full px-2 font-sans text-[16px] font-bold outline-none disabled:pointer-events-none"
                        onChange={onUpdate(id, "title")}
                    />
                </div>
                <button
                    type="button"
                    className={`relative z-10 h-[24px] w-[24px] flex cursor-pointer justify-center items-center ${
                        isShared === "true" ? "text-(--secondary)" : ""
                    }`}
                    aria-label={isShared === "true" ? "Unshare sticker" : "Share sticker"}
                    title={isShared === "true" ? "Shared - click to stop sharing" : "Share this sticker"}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onShare(id)}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="12"
                        height="12"
                        fill="currentColor"
                        viewBox="0 0 16 16"
                    >
                        <path d="M13.5 1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3M11 2.5a2.5 2.5 0 1 1 .603 1.628l-6.718 3.12a2.5 2.5 0 0 1 0 1.504l6.718 3.12a2.5 2.5 0 1 1-.488.876l-6.718-3.12a2.5 2.5 0 1 1 0-3.256l6.718-3.12A2.5 2.5 0 0 1 11 2.5" />
                    </svg>
                </button>
                <button
                    type="button"
                    className="relative z-10 h-[24px] w-[24px] flex cursor-pointer justify-center items-center"
                    aria-label="Edit sticker"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={toggleEditingTitle}
                >
                    {!isTitleEditEnabled ? (
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="12"
                            height="12"
                            fill="currentColor"
                            viewBox="0 0 16 16"
                        >
                            <path d="M12.854.146a.5.5 0 0 0-.707 0L10.5 1.793 14.207 5.5l1.647-1.646a.5.5 0 0 0 0-.708zm.646 6.061L9.793 2.5 3.293 9H3.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.207zm-7.468 7.468A.5.5 0 0 1 6 13.5V13h-.5a.5.5 0 0 1-.5-.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.5-.5V10h-.5a.5.5 0 0 1-.175-.032l-.179.178a.5.5 0 0 0-.11.168l-2 5a.5.5 0 0 0 .65.65l5-2a.5.5 0 0 0 .168-.11z" />
                        </svg>
                    ) : (
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="12"
                            height="12"
                            fill="currentColor"
                            viewBox="0 0 16 16"
                        >
                            <path d="M0 1.5A1.5 1.5 0 0 1 1.5 0H3v5.5A1.5 1.5 0 0 0 4.5 7h7A1.5 1.5 0 0 0 13 5.5V0h.086a1.5 1.5 0 0 1 1.06.44l1.415 1.414A1.5 1.5 0 0 1 16 2.914V14.5a1.5 1.5 0 0 1-1.5 1.5H14v-5.5A1.5 1.5 0 0 0 12.5 9h-9A1.5 1.5 0 0 0 2 10.5V16h-.5A1.5 1.5 0 0 1 0 14.5z" />
                            <path d="M3 16h10v-5.5a.5.5 0 0 0-.5-.5h-9a.5.5 0 0 0-.5.5zm9-16H4v5.5a.5.5 0 0 0 .5.5h7a.5.5 0 0 0 .5-.5zM9 1h2v4H9z" />
                        </svg>
                    )}
                </button>
            </div>

            <StickerEditor content={content} onChange={onContentChange(id)} />

            <button
                type="button"
                className="absolute right-0 bottom-0 h-5 w-5 cursor-nwse-resize"
                aria-label="Resize sticker"
            />

            {isDragging ? (
                <div className="pointer-events-none absolute inset-0 ring-2 ring-white/40" />
            ) : null}
        </div>
    );
}

export default Sticker;
