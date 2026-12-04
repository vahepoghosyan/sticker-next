export type Note = {
    id: string;
    title: string;
    content: string;
    /** Slot 0-4 in the active theme's palette. */
    colorIndex: number;
    isMinimized: string;
    isInSideMenu: string;
    isShared: string;
    positionX: number;
    positionY: number;
    zIndex: number;
};

export type Sticker = {
    id: string;
    title: string;
    content: string;
    /** Slot 0-4 in the active theme's palette. */
    colorIndex: number;
    isMinimized: string;
    isInSideMenu: string;
    isShared: string;
    positionX: number;
    positionY: number;
    zIndex: number;
};

export type StickerProps = Sticker & {
    layout: "board" | "stack";
    onActivate: (id: string) => () => void;
    onUpdate: (
        id: string,
        field: "title"
    ) => (e: React.ChangeEvent<HTMLInputElement>) => void;
    onContentChange: (id: string) => (content: string) => void;
    onRemove: (id: string) => () => void;
    onMinimize: (id: string) => () => void;
    onMoveSideMenu: (id: string) => () => void;
    onShare: (id: string) => () => void;
    scrollRef?: (el: HTMLDivElement | null) => void;
};
