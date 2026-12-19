"use client";

import { useActiveSection } from "./fx/use-active-section";

export function SectionNav({ links }: { links: { id: string; title: string }[] }) {
    const active = useActiveSection(links.map((l) => l.id));

    return (
        <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
                <a
                    key={l.id}
                    href={`#${l.id}`}
                    aria-current={active === l.id ? "true" : undefined}
                    className={`relative rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${active === l.id
                            ? "bg-primary/10 text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    {l.title}
                </a>
            ))}
        </nav>
    );
}