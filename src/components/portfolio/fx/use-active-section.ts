"use client";

import { useEffect, useState } from "react";

export function useActiveSection(ids: string[]) {
    const [active, setActive] = useState<string | null>(null);
    const key = ids.join("|");

    useEffect(() => {
        const list = key ? key.split("|") : [];
        const els = list
            .map((id) => document.getElementById(id))
            .filter((e): e is HTMLElement => !!e);
        if (!els.length) return;

        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
            },
            { rootMargin: "-40% 0px -55% 0px" }
        );
        els.forEach((el) => io.observe(el));

        const onScroll = () => {
            if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 8) {
                setActive(list[list.length - 1]);
            }
        };
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => {
            io.disconnect();
            window.removeEventListener("scroll", onScroll);
        };
    }, [key]);

    return active;
}