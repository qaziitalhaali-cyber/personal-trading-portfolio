"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

const NUM = /-?\d[\d,]*\.?\d*/;

export function CountUp({
    value,
    className,
}: {
    value: string;
    className?: string;
}) {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true, margin: "-60px" });
    const reduce = useReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el || !inView || reduce) return;
        const m = value.match(NUM);
        if (!m || m.index === undefined) return;

        const raw = m[0];
        const target = parseFloat(raw.replace(/,/g, ""));
        if (!Number.isFinite(target)) return;

        const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
        const commas = raw.includes(",");
        const pre = value.slice(0, m.index);
        const post = value.slice(m.index + raw.length);
        const fmt = (n: number) =>
            commas
                ? n.toLocaleString("en-US", {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                })
                : n.toFixed(decimals);

        const controls = animate(0, target, {
            duration: 1.4,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: (v) => {
                el.textContent = pre + fmt(v) + post;
            },
            onComplete: () => {
                el.textContent = value;
            },
        });
        return () => controls.stop();
    }, [inView, reduce, value]);

    return (
        <span ref={ref} className={className}>
            {value}
        </span>
    );
}