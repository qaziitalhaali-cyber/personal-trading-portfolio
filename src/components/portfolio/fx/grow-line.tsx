"use client";

import { motion, useReducedMotion } from "framer-motion";

export function GrowLine({
    axis = "y",
    className = "",
}: {
    axis?: "x" | "y";
    className?: string;
}) {
    const reduce = useReducedMotion();
    const from = axis === "y" ? { scaleY: 0 } : { scaleX: 0 };
    const to = axis === "y" ? { scaleY: 1 } : { scaleX: 1 };

    return (
        <motion.div
            aria-hidden="true"
            className={`absolute ${axis === "y" ? "origin-top bg-gradient-to-b" : "origin-left bg-gradient-to-r"} from-primary/50 to-border ${className}`}
            initial={reduce ? false : from}
            whileInView={to}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
    );
}