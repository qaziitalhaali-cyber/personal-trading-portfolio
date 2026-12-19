"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function TiltCard({
    children,
    className = "",
    max = 6,
}: {
    children: ReactNode;
    className?: string;
    max?: number;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const frame = useRef(0);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const canTilt = () =>
        window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!canTilt()) return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg)`;
            el.style.setProperty("--mx", `${px * 100}%`);
            el.style.setProperty("--my", `${py * 100}%`);
        });
    };

    const onLeave = () => {
        cancelAnimationFrame(frame.current);
        if (ref.current) ref.current.style.transform = "";
    };

    return (
        <div
            ref={ref}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            className={`tilt-card ${className}`}
        >
            {children}
        </div>
    );
}