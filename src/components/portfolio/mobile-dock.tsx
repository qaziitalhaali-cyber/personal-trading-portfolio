"use client";

import {
    BarChart3,
    BookOpen,
    Crosshair,
    Flag,
    Home,
    Lightbulb,
    Mail,
    TrendingUp,
    type LucideIcon,
} from "lucide-react";
import { useActiveSection } from "./fx/use-active-section";

const META: Record<string, { label: string; icon: LucideIcon }> = {
    hero: { label: "Overview", icon: Home },
    performance: { label: "Stats", icon: BarChart3 },
    equity_curve: { label: "Curve", icon: TrendingUp },
    strategies: { label: "Strategies", icon: Lightbulb },
    techniques: { label: "Setups", icon: Crosshair },
    journey: { label: "Journey", icon: Flag },
    learning: { label: "Roadmap", icon: BookOpen },
    contact: { label: "Connect", icon: Mail },
};

export function MobileDock({
    sections,
}: {
    sections: { id: string; type: string }[];
}) {
    const middle = sections
        .filter((s) => s.type !== "hero" && s.type !== "contact" && META[s.type])
        .slice(0, 3);
    const contact = sections.find((s) => s.type === "contact");
    const items = [
        { id: "hero", type: "hero" },
        ...middle,
        ...(contact ? [contact] : []),
    ];

    const active = useActiveSection(items.map((i) => i.id));

    return (
        <nav
            aria-label="Section navigation"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
            <ul className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-1 rounded-full border border-border/70 bg-card/90 p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)] backdrop-blur-md sm:max-w-md">
                {items.map((item) => {
                    const { label, icon: Icon } = META[item.type];
                    const isActive = (active ?? "hero") === item.id;
                    return (
                        <li key={item.id} className="flex-1">
                            <a
                                href={`#${item.id}`}
                                aria-current={isActive ? "true" : undefined}
                                className={`flex flex-col items-center gap-0.5 rounded-full p-1.5 text-[10px] font-medium transition-colors ${isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                <Icon className="h-4 w-4" />
                            </a>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}