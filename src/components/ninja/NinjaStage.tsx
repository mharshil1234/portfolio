"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Ink-brush ninja drawn in SVG (viewBox 400x500, ground at y=442, facing left).
 *
 * Poses, in the order the intro plays them:
 *  - .pose-a: airborne, blazing sword raised overhead (trailed by .ghost afterimages)
 *  - .pose-swing: mid-strike, diving forward with the blade sweeping down (one beat, under the .smear arc)
 *  - .pose-b: kneeling, sword driven into the ground (final pose, shown in the hero)
 *
 * Everything sits in a `.cam` group the intro can push in on and punch. The intro animates all of this by
 * class name; the hero shows only the final state.
 */

const IMPACT = { x: 157, y: 442 };
export const NINJA_IMPACT = IMPACT;

/** Manga speed lines radiating from a point (thin wedges out to well past the frame). */
function radialLines(c: { x: number; y: number }, count: number, innerBase: number) {
    return Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 3) * 0.04;
        const inner = innerBase + (i % 5) * 18;
        const outer = 1200;
        const w = 5 + (i % 4) * 3;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const r = (n: number) => Math.round(n * 10) / 10;
        const p1 = `${r(c.x + dx * inner)},${r(c.y + dy * inner)}`;
        const p2 = `${r(c.x + dx * outer - dy * w)},${r(c.y + dy * outer + dx * w)}`;
        const p3 = `${r(c.x + dx * outer + dy * w)},${r(c.y + dy * outer - dx * w)}`;
        return `${p1} ${p2} ${p3}`;
    });
}

// Speed lines around the leap, and focus lines converging on the strike point
const SPEED_LINES = radialLines({ x: 255, y: 170 }, 32, 220);
const FOCUS_LINES = radialLines(IMPACT, 40, 170);

// Sparks thrown up from the impact: [angle in degrees (negative is up), distance]
const SPARKS = Array.from({ length: 18 }, (_, i) => [-172 + i * 9.5 + ((i * 7) % 5), 90 + ((i * 37) % 110)] as const);

// Rock chips: [dx, peak height, size]
const DEBRIS = [
    [-120, 90, 5], [-80, 140, 4], [-40, 170, 3], [-150, 60, 3], [60, 150, 4], [110, 100, 5], [150, 70, 3], [30, 190, 3],
] as const;

// Ink splatter around the impact point (fixed so server and client render the same)
const SPLATS = [
    [-38, -14, 5], [-62, -6, 3], [-24, -30, 4], [30, -18, 6], [56, -8, 3], [44, -34, 3],
    [-82, -2, 2.5], [86, -4, 2.5], [-10, -44, 2], [16, -50, 3],
] as const;

const CRACKS = [
    "M157 442 L128 447 L104 440 L74 449 L40 443 L8 450",
    "M157 442 L188 448 L222 440 L256 450 L296 443 L330 449",
    "M128 447 L118 462",
    "M222 440 L234 458",
    "M74 449 L66 466",
    "M256 450 L270 470",
];

const EMBER_COUNT = 22;

export function NinjaStage({ variant, className = "" }: { variant: "intro" | "hero"; className?: string }) {
    const root = useRef<HTMLDivElement>(null);
    const id = `ninja-${variant}`;
    const ink = variant === "intro" ? "#14110f" : "#ece6da";
    const isHero = variant === "hero";

    // Embers drifting up from the cracks in the ground, forever
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                gsap.utils.toArray<SVGCircleElement>(".ember").forEach((el) => {
                    gsap.fromTo(
                        el,
                        {
                            attr: { cx: () => gsap.utils.random(40, 310), cy: () => gsap.utils.random(438, 448) },
                            opacity: 1,
                            x: 0,
                            y: 0,
                        },
                        {
                            x: () => gsap.utils.random(-30, 30),
                            y: () => gsap.utils.random(-170, -60),
                            opacity: 0,
                            duration: () => gsap.utils.random(1.6, 3.2),
                            ease: "power1.out",
                            repeat: -1,
                            repeatRefresh: true,
                            delay: gsap.utils.random(0, 2.5),
                        },
                    );
                });
                // Headband tails flutter
                gsap.to(".tail", {
                    rotate: 6,
                    transformOrigin: "0% 50%",
                    duration: 0.35,
                    ease: "sine.inOut",
                    yoyo: true,
                    repeat: -1,
                    stagger: 0.12,
                });
                // Cracks smoulder
                gsap.to(".crack", { opacity: 0.55, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.2 });
            });
            return () => mm.revert();
        },
        { scope: root },
    );

    const limb = { fill: "none", stroke: ink, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

    return (
        <div ref={root} className={`stage pointer-events-none absolute inset-0 ${className}`}>
            <svg
                viewBox="0 0 400 500"
                preserveAspectRatio="xMidYMax meet"
                className="absolute -bottom-[2vh] left-1/2 h-[62vh] -translate-x-1/2 overflow-visible md:left-auto md:right-[3vw] md:h-[56vh] md:translate-x-0 lg:h-[72vh]"
                aria-hidden
            >
                <defs>
                    {/* Rough, bleeding brush edges */}
                    <filter id={`${id}-ink`} x="-20%" y="-20%" width="140%" height="140%">
                        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="n" />
                        <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                    <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
                        <feGaussianBlur stdDeviation="5" result="b" />
                        <feMerge>
                            <feMergeNode in="b" />
                            <feMergeNode in="b" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    <linearGradient id={`${id}-blade`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#ff5a1f" />
                        <stop offset="0.5" stopColor="#fff4d6" />
                        <stop offset="1" stopColor="#ff8a1f" />
                    </linearGradient>
                    {/* Polished steel for the planted katana: dark spine, bright bevel, grey edge */}
                    <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="#4b525c" />
                        <stop offset="0.45" stopColor="#c9ced6" />
                        <stop offset="0.6" stopColor="#f4f6f8" />
                        <stop offset="1" stopColor="#7d858f" />
                    </linearGradient>
                    <linearGradient id={`${id}-smear`} x1="1" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                        <stop offset="0.4" stopColor="#ffd28a" />
                        <stop offset="1" stopColor="#ff5a1f" />
                    </linearGradient>
                    <radialGradient id={`${id}-backlight`}>
                        <stop offset="0" stopColor="#ff7a1a" stopOpacity="0.35" />
                        <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
                    </radialGradient>
                </defs>

                <g className="cam">
                {/* Warm backlight from the glowing cracks (hero only) */}
                {isHero && <ellipse cx="170" cy="430" rx="260" ry="150" fill={`url(#${id}-backlight)`} />}

                {/* Manga speed lines */}
                <g className="speed" opacity={0} fill={ink}>
                    {SPEED_LINES.map((pts, i) => (
                        <polygon key={i} points={pts} opacity={0.5 + (i % 3) * 0.2} />
                    ))}
                </g>

                {/* Manga focus lines, converging on the strike */}
                {!isHero && (
                    <g className="focus" opacity={0} fill={ink}>
                        {FOCUS_LINES.map((pts, i) => (
                            <polygon key={i} points={pts} opacity={0.55 + (i % 3) * 0.15} />
                        ))}
                    </g>
                )}

                {/* Ground */}
                <path
                    className="ground"
                    d="M-1600 443 C-400 440 800 446 2000 442"
                    stroke={ink}
                    strokeWidth={3}
                    strokeOpacity={isHero ? 0.15 : 0.7}
                    fill="none"
                    filter={`url(#${id}-ink)`}
                />

                {/* Impact shockwave */}
                <ellipse className="shock" cx={IMPACT.x} cy={IMPACT.y} rx="120" ry="18" fill="none" stroke="#ff9a3c" strokeWidth={3} opacity={0} />

                {/* Glowing ground cracks */}
                <g filter={`url(#${id}-glow)`}>
                    {CRACKS.map((d, i) => (
                        <path key={i} className="crack" d={d} stroke="#ff7a1a" strokeWidth={i < 2 ? 3 : 2} fill="none" strokeLinecap="round" />
                    ))}
                </g>

                {/* ------------------------- Pose A: airborne, sword raised ------------------------- */}
                {!isHero &&
                    [0, 1, 2].map((i) => (
                        <g key={i} className="ghost" opacity={0} filter={`url(#${id}-ink)`}>
                            <PoseABody ink={ink} />
                        </g>
                    ))}
                <g className="pose-a" opacity={0}>
                    {/* blade raised overhead, already burning */}
                    <g filter={`url(#${id}-glow)`}>
                        <path d="M280 76 L291 85 L368 6 L361 0 Z" fill={`url(#${id}-blade)`} />
                    </g>
                    <g filter={`url(#${id}-ink)`}>
                        <PoseABody ink={ink} />
                    </g>
                </g>
                {/* Glint on the raised blade's tip, at the top of the leap */}
                {!isHero && (
                    <g className="glint" transform="translate(366 4)" filter={`url(#${id}-glow)`}>
                        <path d="M0 -34 L5 -5 L34 0 L5 5 L0 34 L-5 5 L-34 0 L-5 -5 Z" fill="#ff8a1f" />
                        <path d="M0 -20 L3 -3 L20 0 L3 3 L0 20 L-3 3 L-20 0 L-3 -3 Z" fill="#fffaf0" />
                    </g>
                )}

                {/* ------------------------- Pose: mid-swing ------------------------- */}
                {!isHero && (
                    <g className="pose-swing" opacity={0}>
                        <g filter={`url(#${id}-glow)`}>
                            <path d="M150 262 L160 272 L48 368 L38 360 Z" fill={`url(#${id}-blade)`} />
                        </g>
                        <g filter={`url(#${id}-ink)`}>
                            <path d="M250 268 L292 300 L320 328" {...limb} strokeWidth={24} />
                            <path d="M226 270 L196 310 L206 352" {...limb} strokeWidth={24} />
                            <path d="M214 196 C232 186 258 192 266 206 C272 232 266 256 254 272 L218 268 C208 246 204 220 214 196 Z" fill={ink} />
                            <circle cx="206" cy="180" r="20" fill={ink} />
                            <path d="M222 172 C248 160 272 150 304 156" {...limb} strokeWidth={5} />
                            <path d="M222 178 C246 180 270 186 298 196" {...limb} strokeWidth={4} />
                            <path d="M220 206 L180 236 L148 262" {...limb} strokeWidth={17} />
                            <path d="M240 210 L190 246 L152 268" {...limb} strokeWidth={15} />
                            <circle cx="150" cy="266" r="10" fill={ink} />
                        </g>
                    </g>
                )}

                {/* Slash arc: the blade tip's path from overhead, round the front, down into the ground */}
                {!isHero && (
                    <g className="smear" opacity={0}>
                        <defs>
                            <clipPath id={`${id}-smear-clip`}>
                                <rect className="smear-reveal" x="-100" y="-20" width="600" height="0" />
                            </clipPath>
                        </defs>
                        <g clipPath={`url(#${id}-smear-clip)`}>
                            <path
                                d="M368 6 C220 -10 40 120 34 300 C32 380 90 430 157 443 C110 410 80 360 84 300 C92 170 220 60 368 6 Z"
                                fill={`url(#${id}-smear)`}
                            />
                            <path d="M368 6 C220 -10 40 120 34 300 C32 380 90 430 157 443" fill="none" stroke="#fffaf0" strokeWidth={3} filter={`url(#${id}-glow)`} />
                        </g>
                    </g>
                )}

                {/* ------------------------- Pose B: kneeling, sword planted ------------------------- */}
                <g className="pose-b" opacity={isHero ? 1 : 0}>
                    <g filter={`url(#${id}-ink)`}>
                        {/* back leg kneeling, front leg planted */}
                        <path d="M248 330 L286 432 L342 440" {...limb} strokeWidth={26} />
                        <path d="M228 332 L176 356 L170 440" {...limb} strokeWidth={26} />
                        <path d="M170 440 L146 442" {...limb} strokeWidth={13} />
                        {/* torso */}
                        <path d="M210 232 C228 226 252 228 262 240 C270 270 268 300 258 332 L216 336 C204 300 200 262 210 232 Z" fill={ink} />
                        {/* head + flowing headband */}
                        <circle cx="228" cy="212" r="21" fill={ink} />
                        <path className="tail" d="M246 205 C270 198 292 188 322 194" {...limb} strokeWidth={5} />
                        <path className="tail" d="M246 210 C268 214 288 222 316 228" {...limb} strokeWidth={4} />
                        {/* arms gripping the hilt */}
                        <path d="M218 244 L186 280 L157 296" {...limb} strokeWidth={18} />
                        <path d="M244 246 L198 288 L161 304" {...limb} strokeWidth={16} />
                        <circle cx="158" cy="300" r="10" fill={ink} />
                        {/* wrapped hilt with a pommel cap */}
                        <path d="M157 266 L157 312" {...limb} strokeWidth={8} />
                        <path d="M154 272 L160 278 M154 282 L160 288 M154 292 L160 298 M154 302 L160 308" stroke={isHero ? "#050505" : "#ebe3d3"} strokeWidth={1.2} opacity={0.5} />
                        <rect x="153" y="262" width="8" height="5" rx="1.5" fill={ink} />
                    </g>
                    {/* katana, driven into the ground: guard, collar, then a slightly curved steel blade */}
                    <ellipse cx="157.5" cy="316" rx="15" ry="4.5" fill={isHero ? "#2a2622" : "#14110f"} stroke={ink} strokeWidth={1.5} />
                    <rect x="152" y="319" width="11" height="6" rx="1" fill="#c9a24a" />
                    <path className="blade" d="M152.5 325 C151.5 362 152.5 402 155 443 L159.5 443 C161.5 402 163 362 163.5 325 Z" fill={`url(#${id}-steel)`} />
                    {/* temper line (hamon) and a bright edge */}
                    <path d="M160.5 328 q1.6 6 0 12 q-1.6 6 0 12 q1.6 6 0 12 q-1.6 6 0 12 q1.6 6 0 12 q-1.6 6 0 12 q1.6 6 0 12 q-1.6 6 0 12 q1.2 5 -0.4 10" fill="none" stroke="#ffffff" strokeWidth={0.9} opacity={0.4} />
                    <path d="M163.2 327 C162.6 364 161.2 402 159.2 441" fill="none" stroke="#ffffff" strokeWidth={1.1} opacity={0.75} />
                    {/* still white-hot from the strike: ignites on impact (intro) and keeps blazing (hero) */}
                    <path
                        className="blade-heat"
                        d="M152.5 325 C151.5 362 152.5 402 155 443 L159.5 443 C161.5 402 163 362 163.5 325 Z"
                        fill={`url(#${id}-blade)`}
                        opacity={isHero ? 1 : 0}
                        filter={`url(#${id}-glow)`}
                    />
                    {/* a faint glow where the blade bites into the ground */}
                    <ellipse cx="157" cy="443" rx="16" ry="3.5" fill="#ff7a1a" opacity={0.55} filter={`url(#${id}-glow)`} />
                </g>

                {/* Ink splatter from the impact */}
                <g filter={`url(#${id}-ink)`} fill={ink}>
                    {SPLATS.map(([dx, dy, r], i) => (
                        <circle key={i} className="splat" cx={IMPACT.x + dx} cy={IMPACT.y + dy} r={r} opacity={isHero ? 0.6 : 1} />
                    ))}
                </g>

                {!isHero && (
                    <>
                        {/* Dust kicked out along the ground */}
                        <g fill={ink}>
                            {[-1, 1, -1, 1, -1, 1].map((side, i) => (
                                <ellipse
                                    key={i}
                                    className="dust"
                                    data-side={side}
                                    cx={IMPACT.x + side * (14 + i * 6)}
                                    cy={IMPACT.y - 6 - (i % 3) * 5}
                                    rx={22 + i * 3}
                                    ry={9 + (i % 3) * 2}
                                    opacity={0}
                                    filter={`url(#${id}-ink)`}
                                />
                            ))}
                        </g>
                        {/* Rock chips */}
                        <g fill={ink}>
                            {DEBRIS.map(([dx, h, sz], i) => (
                                <polygon
                                    key={i}
                                    className="debris"
                                    data-dx={dx}
                                    data-h={h}
                                    points={`${IMPACT.x - sz},${IMPACT.y} ${IMPACT.x},${IMPACT.y - sz * 1.4} ${IMPACT.x + sz},${IMPACT.y - sz * 0.3}`}
                                    opacity={0}
                                />
                            ))}
                        </g>
                        {/* Sparks */}
                        <g filter={`url(#${id}-glow)`}>
                            {SPARKS.map(([a, d], i) => (
                                <g key={i} transform={`translate(${IMPACT.x} ${IMPACT.y - 4}) rotate(${a})`}>
                                    <line className="spark" data-d={d} x1="0" y1="0" x2={10 + (i % 3) * 6} y2="0" stroke={i % 3 ? "#ffd28a" : "#fff6dc"} strokeWidth={2.2} strokeLinecap="round" opacity={0} />
                                </g>
                            ))}
                        </g>
                        {/* Manga sound effect: 斬 ("slash"), brushed in on the hit */}
                        <text
                            className="sfx"
                            x="40"
                            y="250"
                            textAnchor="middle"
                            fontSize="150"
                            fontWeight="900"
                            fill="#c4161c"
                            opacity={0}
                            style={{ fontFamily: "var(--font-jp)" }}
                            filter={`url(#${id}-ink)`}
                        >
                            斬
                        </text>
                    </>
                )}

                {/* Rising embers */}
                <g className="embers" opacity={isHero ? 1 : 0} fill="#ffb347">
                    {Array.from({ length: EMBER_COUNT }, (_, i) => (
                        <circle key={i} className="ember" cx={157} cy={440} r={1.2 + (i % 3) * 0.8} opacity={0} />
                    ))}
                </g>

                {/* Hanko seal stamp (intro only) */}
                {!isHero && (
                    <g className="stamp" opacity={0} transform="translate(318 300)">
                        <rect x="-26" y="-26" width="52" height="52" rx="4" fill="#c4161c" filter={`url(#${id}-ink)`} />
                        <path
                            transform="translate(-17 -17) scale(0.34)"
                            d="M50 0 L61 39 L100 50 L61 61 L50 100 L39 61 L0 50 L39 39 Z M50 43 A7 7 0 1 0 50.01 43 Z"
                            fill="#f3ebdd"
                            fillRule="evenodd"
                        />
                    </g>
                )}
                </g>
            </svg>
        </div>
    );
}

/** Pose A's body (no blade): airborne, arms raised overhead gripping the hilt. Shared with the afterimages. */
function PoseABody({ ink }: { ink: string }) {
    const limb = { fill: "none", stroke: ink, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    return (
        <>
            <path d="M266 110 L285 80" {...limb} strokeWidth={8} />
            <path d="M272 72 L293 89" {...limb} strokeWidth={6} />
            <path d="M232 176 L246 128 L268 98" {...limb} strokeWidth={17} />
            <path d="M258 180 L266 132 L277 101" {...limb} strokeWidth={15} />
            <circle cx="272" cy="99" r="10" fill={ink} />
            <path d="M222 168 C240 160 262 166 270 178 C282 205 284 232 276 256 L240 252 C228 226 216 196 222 168 Z" fill={ink} />
            <circle cx="238" cy="150" r="20" fill={ink} />
            <path className="tail" d="M255 144 C280 130 300 122 334 128" {...limb} strokeWidth={5} />
            <path className="tail" d="M255 149 C278 146 300 148 328 160" {...limb} strokeWidth={4} />
            <path d="M246 252 L212 272 L228 306" {...limb} strokeWidth={24} />
            <path d="M268 254 L302 278 L334 300" {...limb} strokeWidth={24} />
        </>
    );
}
