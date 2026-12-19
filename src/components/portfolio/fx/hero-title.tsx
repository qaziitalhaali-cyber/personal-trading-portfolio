"use client";

import type * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

export function HeroTitle({
    text,
    className,
    style,
}: {
    text: string;
    className?: string;
    style?: React.CSSProperties;
}) {
    const reduce = useReducedMotion();
    const words = (text ?? "").split(" ");

    if (reduce) return <h1 className={className} style={style}>{text}</h1>;

    return (
        <h1
            className={className}
            aria-label={text}
            style={{ perspective: 800, ...style }}
        >
            {words.map((w, i) => (
                <motion.span
                    key={i}
                    aria-hidden="true"
                    className="mr-[0.25em] inline-block origin-bottom last:mr-0"
                    initial={{ opacity: 0, y: 24, rotateX: -70 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    transition={{
                        duration: 0.8,
                        delay: 0.1 + i * 0.12,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                >
                    {w}
                </motion.span>
            ))}
        </h1>
    );
}