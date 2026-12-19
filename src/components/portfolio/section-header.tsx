import type { LucideIcon } from "lucide-react";
import { Reveal } from "./fx/reveal";

export function SectionHeader({
    title,
    subtitle,
    icon: Icon,
}: {
    title: string;
    subtitle?: string | null;
    icon: LucideIcon;
}) {
    return (
        <Reveal className="mb-8 sm:mb-10">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
                <span className="mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm sm:h-11 sm:w-11">
                    <Icon className="h-5 w-5" />
                </span>
                <h2
                    className="text-balance text-4xl sm:text-5xl lg:text-[3.5rem] font-normal leading-[1.05] tracking-tight text-[#111] dark:text-foreground"
                    style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                    {title}
                </h2>
                {subtitle && (
                    <p className="mt-2.5 max-w-xl text-center text-xs text-muted-foreground sm:text-sm">
                        {subtitle}
                    </p>
                )}
            </div>
        </Reveal>
    );
}