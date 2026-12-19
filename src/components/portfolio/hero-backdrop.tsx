const CANDLES = Array.from({ length: 18 }, (_, i) => {
    const h = 26 + ((i * 37) % 34);
    const mid = 250 - i * 6 + Math.sin(i * 1.7) * 28;
    return { x: 760 + i * 24, y: mid - h / 2, h, up: i % 3 !== 1 };
});

export function HeroBackdrop() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
        >
            <svg
                viewBox="0 0 1200 400"
                preserveAspectRatio="xMidYMid slice"
                className="animate-drift h-full w-full"
            >
                {Array.from({ length: 14 }, (_, i) => (
                    <path
                        key={i}
                        d={`M-40 ${230 + i * 5} C 240 ${90 + i * 3}, 420 ${360 - i * 2}, 640 ${215 + i * 4} S 1000 ${70 + i * 3}, 1240 ${170 + i * 5}`}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="1"
                        strokeOpacity={0.1 + i * 0.016}
                    />
                ))}
                {CANDLES.map((c, i) => (
                    <g key={i} opacity={c.up ? 0.22 : 0.12}>
                        <line
                            x1={c.x + 4}
                            x2={c.x + 4}
                            y1={c.y - 10}
                            y2={c.y + c.h + 10}
                            stroke="var(--primary)"
                            strokeWidth="1"
                        />
                        <rect
                            x={c.x}
                            y={c.y}
                            width="8"
                            height={c.h}
                            rx="1.5"
                            fill="var(--primary)"
                        />
                    </g>
                ))}
            </svg>
        </div>
    );
}