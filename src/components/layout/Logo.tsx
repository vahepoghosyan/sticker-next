/**
 * The Sticker mark, colored by the active theme: back square = the palette's
 * 1st color (--logo-1), tilted front square = its 3rd (--logo-2). Same shapes
 * as public/favicon.svg, which stays fixed for browser tabs and app icons.
 */
export default function Logo({ size = 24 }: { size?: number }) {
    return (
        <svg
            width={(size * 28) / 26}
            height={size}
            viewBox="0 0 28 26"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <rect y="3" width="20" height="20" fill="var(--logo-1)" />
            <rect
                x="9.02344"
                y="0.181641"
                width="20"
                height="20"
                transform="rotate(20 9.02344 0.181641)"
                fill="var(--logo-2)"
            />
        </svg>
    );
}
