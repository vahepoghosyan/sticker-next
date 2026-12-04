"use client";

import { useState, useRef, useEffect } from "react";
import { useThemeStore } from "@/features/theme/store";
import { themes } from "@/features/theme/themes";
import { loadThemeFromSettings, selectTheme } from "@/features/theme/settings";
import { useToastStore } from "@/features/toast/store";

export default function ThemeSelector() {
    const themeId = useThemeStore((s) => s.themeId);
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    // Only rendered for signed-in users, so this is where the saved theme loads.
    useEffect(() => {
        loadThemeFromSettings();
    }, []);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        }
        if (isOpen) document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className="flex items-center gap-1.5 cursor-pointer rounded px-2 py-1 text-(--panel-text)/80 hover:text-(--panel-text) hover:bg-(--panel-text)/10 text-sm"
                title="Change theme"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                >
                    <path d="M8 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3m4 3a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M5 6.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m.5 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3" />
                    <path d="M16 8c0 3.15-1.866 2.585-3.567 2.07C11.42 9.763 10.465 9.473 10 10c-.603.683-.475 1.819-.351 2.92C9.826 14.495 9.996 16 8 16a8 8 0 1 1 8-8m-8 7c.611 0 .654-.171.655-.176.078-.146.154-.807.047-1.801-.116-1.07-.272-2.6.498-3.49.372-.422.887-.498 1.344-.402l-.01-.008a.5.5 0 0 0-.01-.007c-.165-.101-.379-.238-.379-.477a.5.5 0 0 1 .5-.5" />
                </svg>
                Theme
            </button>

            {isOpen && (
                <div className="absolute right-0 top-full mt-1 z-[9999] w-56 rounded-lg border border-white/10 bg-[#1b1d1d] shadow-xl py-1">
                    {themes.map((theme) => (
                        <button
                            key={theme.id}
                            type="button"
                            onClick={() => {
                                setIsOpen(false);
                                selectTheme(theme.id).then((saved) => {
                                    if (!saved) {
                                        useToastStore
                                            .getState()
                                            .show("Theme applied, but couldn't save it to your settings.", "error");
                                    }
                                });
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-white/5 text-left ${themeId === theme.id ? "bg-white/10" : ""}`}
                        >
                            <div className="flex gap-1 shrink-0">
                                {theme.colors.map((c) => (
                                    <span
                                        key={c}
                                        className="w-3 h-3 rounded-full block"
                                        style={{ backgroundColor: c }}
                                    />
                                ))}
                            </div>
                            <span className="text-sm text-white">{theme.name}</span>
                            {themeId === theme.id && (
                                <svg
                                    className="ml-auto text-white/60 shrink-0"
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="12"
                                    height="12"
                                    fill="currentColor"
                                    viewBox="0 0 16 16"
                                >
                                    <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0" />
                                </svg>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
