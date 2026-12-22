"use client";

import { useRef, type RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { rand } from "./stage";

/**
 * Story-mode backdrops, one per chapter. All are decorative silhouettes in the same ink as the sky's
 * mountains, sit behind their section's content and are hidden when the story is skipped.
 */

const SILHOUETTE = "#07070c";
const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Small running ninja: arms and legs swing (CSS) while the page is moving. */
export function MiniNinja({ width = 22 }: { width?: number }) {
    const limb = { stroke: "#ece6da", strokeWidth: 2.6, strokeLinecap: "round" as const };
    return (
        <svg viewBox="0 0 24 30" width={width} height={(width * 28) / 22} className="overflow-visible" aria-hidden>
            {/* the headband's two tails, streaming out behind (it faces right), drawn under the head */}
            <path d="M10 4.6 C6.5 3.6 4 2.2 0.5 2.8" stroke="#c4161c" strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <path d="M10 6.2 C6.8 6.6 4.2 7.8 1.2 7.6" stroke="#c4161c" strokeWidth={1.3} fill="none" strokeLinecap="round" />
            <circle cx="12" cy="5.5" r="4" fill="#ece6da" />
            <line className="limb arm-a" x1="12" y1="11" x2="12" y2="18" {...limb} />
            <line className="limb leg-a" x1="12" y1="18.5" x2="12" y2="28" {...limb} />
            <path d="M12 9.5 L12 19" stroke="#ece6da" strokeWidth={4.2} strokeLinecap="round" />
            <line className="limb leg-b" x1="12" y1="18.5" x2="12" y2="28" {...limb} />
            <line className="limb arm-b" x1="12" y1="11" x2="12" y2="18" {...limb} />
        </svg>
    );
}

/** Cherry petals drifting right to left across a scene, forever. */
function usePetals(scope: RefObject<HTMLElement | null>) {
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.utils.toArray<SVGElement>(".petal").forEach((el, i) => {
                    gsap.fromTo(
                        el,
                        { x: () => gsap.utils.random(0, 300), y: () => gsap.utils.random(-40, 120), rotate: 0 },
                        {
                            keyframes: { opacity: [0, 1, 1, 0] },
                            x: () => -gsap.utils.random(900, 1400),
                            y: () => `+=${gsap.utils.random(80, 220)}`,
                            rotate: () => gsap.utils.random(-360, 360),
                            duration: () => gsap.utils.random(9, 15),
                            ease: "none",
                            repeat: -1,
                            repeatRefresh: true,
                            delay: i * 1.7,
                        },
                    );
                });
            });
            return () => mm.revert();
        },
        { scope },
    );
}

/**
 * Chapter I: a cliff edge at dusk, a ninja meditating at the brink with the sword laid down beside them.
 * The cliff rises into place and the low sun lowers toward it as the chapter scrolls by; About's closing
 * push-in then sets it behind the cliff.
 */
export function OriginScene() {
    const ref = useRef<HTMLDivElement>(null);
    usePetals(ref);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                // Ends as the section bottoms out, where About's closing push-in pins it and takes over the sunset
                // (a range past that point would run on through the pin and lurch under the zoom)
                const st = { trigger: ref.current, start: "top bottom", end: "bottom bottom", scrub: true };
                gsap.fromTo(".origin-cliff", { yPercent: 18 }, { yPercent: 0, ease: "none", scrollTrigger: st });
                // the sun comes down to rest just above the ridge (its disc clear of the cliff) for the push-in to set
                gsap.fromTo(".origin-sun", { y: -160 }, { y: -72, ease: "none", scrollTrigger: st });
                gsap.to(".origin-tail", { rotate: 7, transformOrigin: "0% 50%", duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.2 });
                // slow breathing
                gsap.to(".origin-torso", { scaleY: 1.03, transformOrigin: "50% 100%", duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="origin-scene story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden [mask-image:linear-gradient(to_bottom,#000_88%,transparent)] md:block" aria-hidden>
            <svg viewBox="0 0 1440 420" preserveAspectRatio="xMaxYMax slice" className="origin-svg absolute inset-x-0 bottom-0 h-[55%] w-full overflow-visible">
                <defs>
                    <radialGradient id="origin-sun-g">
                        <stop offset="0" stopColor="#ff9a4a" stopOpacity="0.55" />
                        <stop offset="0.45" stopColor="#c4161c" stopOpacity="0.18" />
                        <stop offset="1" stopColor="#c4161c" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="origin-sun-face" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor="#ffd08a" />
                        <stop offset="0.55" stopColor="#ff8a45" />
                        <stop offset="1" stopColor="#d8402c" />
                    </linearGradient>
                </defs>
                {/* the low sun: lowered toward the ridge by the scroll, then set behind the cliff by the push-in */}
                <g className="origin-sunset">
                    <g className="origin-sun">
                        <circle className="origin-sun-glow" cx="1290" cy="250" r="190" fill="url(#origin-sun-g)" />
                        <circle cx="1290" cy="250" r="62" fill="url(#origin-sun-face)" />
                    </g>
                </g>

                <g className="origin-cliff" fill={SILHOUETTE}>
                    {/* the cliff, jutting in from the right */}
                    <path d="M1440 420 L1440 248 L1240 250 C1200 251 1150 252 1120 262 L1104 280 L1118 300 L1090 330 L1108 360 L1080 420 Z" />
                    {/* grass tufts at the edge */}
                    <path d="M1126 262 l4 -12 l3 12 M1236 250 l3 -10 l4 10 M1300 249 l2 -9 l3 9" stroke={SILHOUETTE} strokeWidth="2" fill="none" />

                    {/* where NinjaLeap seats the hero's ninja; the drawn one below stands in when that isn't playing */}
                    <rect className="origin-seat" x="1146" y="253" width="69" height="1" fill="none" />
                    <g className="origin-ninja">
                    {/* meditating ninja: the lap's base runs into the cliff so it sits flush on the sloping edge */}
                    <path d="M1146 256 C1151 239 1206 238 1215 251 L1215 262 L1146 262 Z" />
                    <path className="origin-torso" d="M1168 244 C1165 224 1170 209 1181 205 C1192 209 1196 224 1193 244 Z" />
                    <circle cx="1181" cy="195" r="9.5" />
                    <path className="origin-tail" d="M1189 192 C1200 189 1210 184 1224 186" stroke={SILHOUETTE} strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path className="origin-tail" d="M1189 195 C1199 196 1209 199 1220 205" stroke={SILHOUETTE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <path d="M1172 214 L1161 236" stroke={SILHOUETTE} strokeWidth="6" strokeLinecap="round" />
                    <path d="M1190 214 L1201 236" stroke={SILHOUETTE} strokeWidth="6" strokeLinecap="round" />

                    {/* sword laid down beside them */}
                    <path d="M1222 248.9 L1290 247.9" stroke={SILHOUETTE} strokeWidth="3.4" strokeLinecap="round" />
                    <path d="M1232 244.5 L1232 249" stroke={SILHOUETTE} strokeWidth="3" strokeLinecap="round" />

                    {/* eyes, opened by the chapter's closing push-in (see About), lit by the low sun */}
                    <g className="origin-eyes" opacity={0} stroke="#ffc58a" strokeWidth="1.1" strokeLinecap="round">
                        <path d="M1175.6 194.2 L1178.6 194.6" />
                        <path d="M1183.4 194.6 L1186.4 194.2" />
                    </g>
                    </g>
                    {/* the point that push-in centres on: the ninja's chest */}
                    <circle className="origin-focus" cx="1181" cy="222" r="1" fill="none" />
                </g>

                {/* drifting petals */}
                <g fill="#f3b6c4" opacity="0.75">
                    {Array.from({ length: 7 }, (_, i) => (
                        <g key={i} transform={`translate(${1200 + (i % 3) * 60} ${120 + (i % 4) * 30})`}>
                            <path className="petal" d="M0 0 C3 -4 8 -3 9 0 C8 3 3 4 0 0 Z" opacity={0} />
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}

/**
 * Chapter II: the dojo. Paper lanterns hang from a beam and sway; the board below is where the training happens.
 */
export function DojoScene() {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.utils.toArray<HTMLElement>(".dojo-lantern").forEach((el, i) => {
                    gsap.fromTo(
                        el,
                        { rotate: -3 - i },
                        { rotate: 3 + i, transformOrigin: "50% 0%", duration: 2.6 + i * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1 },
                    );
                });
                gsap.fromTo(
                    ".dojo-beam",
                    { yPercent: -60 },
                    { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "top 30%", scrub: true } },
                );
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    const lanterns = [
        { left: "56%", rope: 70, size: 1 },
        { left: "73%", rope: 120, size: 1.25 },
        { left: "89%", rope: 50, size: 0.9 },
    ];

    return (
        <div ref={ref} className="story-only pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[360px] md:block" aria-hidden>
            <div className="dojo-beam rod-h absolute inset-x-0 top-0 h-5" />
            {lanterns.map((l, i) => (
                <div key={i} className="dojo-lantern absolute top-5 flex flex-col items-center" style={{ left: l.left, transform: `scale(${l.size})`, transformOrigin: "50% 0%" }}>
                    <span className="w-px bg-white/30" style={{ height: l.rope }} />
                    <span className="relative flex h-16 w-11 items-center justify-center rounded-[45%] bg-gradient-to-b from-[#d8371f] via-[#ff6a2b] to-[#c4161c] shadow-[0_0_50px_rgba(255,106,43,0.55)]">
                        <span className="absolute inset-x-0 top-0 h-2 rounded-t-sm bg-[#2a170a]" />
                        <span className="absolute inset-x-0 bottom-0 h-2 rounded-b-sm bg-[#2a170a]" />
                        <span className="font-jp text-sm font-black text-[#2a0a06]/70">{["道", "場", "忍"][i]}</span>
                    </span>
                </div>
            ))}
        </div>
    );
}

/** Rooftops for the village skyline: [x, width, height, tiers] in a 1440-wide frame. */
const VILLAGE = [
    [0, 170, 90, 1], [150, 120, 140, 2], [260, 190, 70, 1], [430, 110, 190, 3], [530, 200, 95, 1],
    [720, 140, 130, 2], [850, 210, 80, 1], [1050, 120, 170, 3], [1160, 170, 100, 1], [1320, 140, 125, 2],
] as const;

/** A curved pagoda roof (eaves flick up at both ends) over a block, repeated per tier. */
function pagoda([x, w, h, tiers]: (typeof VILLAGE)[number]) {
    const base = 300;
    let d = `M${x + w * 0.12} ${base} L${x + w * 0.12} ${base - h * 0.45} L${x + w * 0.88} ${base - h * 0.45} L${x + w * 0.88} ${base} Z `;
    for (let t = 0; t < tiers; t++) {
        const y = base - h * 0.45 - t * (h * 0.55) / tiers;
        const inset = t * w * 0.12;
        const l = x + inset - 8;
        const r = x + w - inset + 8;
        const peak = y - (h * 0.4) / tiers;
        d += `M${l} ${y - 6} C${l + 14} ${y} ${l + w * 0.2} ${peak + 4} ${(l + r) / 2} ${peak} C${r - w * 0.2} ${peak + 4} ${r - 14} ${y} ${r} ${y - 6} L${r - 10} ${y + 4} L${l + 10} ${y + 4} Z `;
    }
    return d;
}

/**
 * A vermilion gate: lacquered timber lit from the upper left, a straw rope with paper streamers across it, black footings.
 * `span` widens the opening; the legs and roof keep their proportions.
 */
export function ToriiGate({ className = "", span = 400 }: { className?: string; span?: number }) {
    const w = span;
    const paint = `torii-${w}`;
    // the rope hangs between the legs; streamers where it sags
    const [l, r, sag] = [101, w - 101, 14];
    const rope = (t: number) => ({ x: Math.round(l + (r - l) * t), y: Math.round(119 + sag * 4 * t * (1 - t)) });
    const streamers = w > 500 ? [0.12, 0.29, 0.71, 0.88] : [0.2, 0.8];
    return (
        <svg viewBox={`0 0 ${w} 360`} className={className} aria-hidden>
            <defs>
                {/* round legs: a highlight down the lit side, a thread of cool light on the far edge */}
                <linearGradient id={paint} x1="0" x2="1">
                    <stop offset="0" stopColor="#7a1416" />
                    <stop offset="0.24" stopColor="#f2543a" />
                    <stop offset="0.42" stopColor="#c42a22" />
                    <stop offset="0.86" stopColor="#4a090e" />
                    <stop offset="1" stopColor="#8a3a48" />
                </linearGradient>
                <linearGradient id={`${paint}-beam`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#ff7350" />
                    <stop offset="0.16" stopColor="#d8382a" />
                    <stop offset="0.7" stopColor="#96191a" />
                    <stop offset="1" stopColor="#4a090e" />
                </linearGradient>
                <linearGradient id={`${paint}-roof`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#3a3548" />
                    <stop offset="0.35" stopColor="#1b1824" />
                    <stop offset="1" stopColor="#0a090e" />
                </linearGradient>
                <linearGradient id={`${paint}-shade`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#14040a" stopOpacity="0.75" />
                    <stop offset="1" stopColor="#14040a" stopOpacity="0" />
                </linearGradient>
            </defs>
            {[78, w - 102].map((x) => (
                <g key={x}>
                    <path d={`M${x + 2} 58 L${x + 22} 58 L${x + 25} 360 L${x - 1} 360 Z`} fill={`url(#${paint})`} />
                    {/* grain, and the shadows the beams throw */}
                    <path d={`M${x + 9} 118 L${x + 8} 210 M${x + 15} 150 L${x + 16} 320 M${x + 6} 230 L${x + 5} 318 M${x + 19} 116 L${x + 20} 190`} stroke="#3a070b" strokeOpacity="0.4" strokeWidth="0.7" fill="none" />
                    <rect x={x + 2} y="70" width="20.4" height="16" fill={`url(#${paint}-shade)`} />
                    <rect x={x + 1.4} y="113" width="21.4" height="20" fill={`url(#${paint}-shade)`} />
                    <path d={`M${x - 3} 326 L${x + 27} 326 L${x + 28} 360 L${x - 4} 360 Z`} fill="#0b0a10" />
                    <path d={`M${x - 3} 326.5 H${x + 27}`} stroke="#c9973f" strokeWidth="1.6" />
                </g>
            ))}
            <rect x="46" y="96" width={w - 92} height="17" fill={`url(#${paint}-beam)`} />
            {/* the wedges that lock the beam into the legs */}
            {[72, 101, w - 109, w - 80].map((x) => (
                <path key={x} d={`M${x} 92 h8 l-1 8 h-6 Z`} fill="#c8352a" stroke="#4a090e" strokeWidth="0.6" />
            ))}
            {[46, w - 50].map((x) => (
                <rect key={x} x={x} y="96" width="4" height="17" fill="#c9973f" />
            ))}
            <rect x={w / 2 - 12} y="58" width="24" height="40" fill="#6d0f14" />
            <path d={`M24 54 Q${w / 2} 40 ${w - 24} 54 L${w - 28} 70 Q${w / 2} 58 28 70 Z`} fill={`url(#${paint}-beam)`} />
            <path d={`M4 26 Q${w / 2} 14 ${w - 4} 26 L${w - 14} 54 Q${w / 2} 38 14 54 Z`} fill={`url(#${paint}-roof)`} />
            <path d={`M14 54 Q${w / 2} 38 ${w - 14} 54`} fill="none" stroke="#c9973f" strokeWidth="1.4" />
            <path d={`M4 26 Q${w / 2} 14 ${w - 4} 26`} fill="none" stroke="#ffdca6" strokeOpacity="0.85" strokeWidth="1.8" />
            {/* the rope: twisted straw, drawn as a cord with its strands across it */}
            <path d={`M${l} 119 Q${w / 2} ${119 + sag * 2} ${r} 119`} fill="none" stroke="#5d4524" strokeWidth="7.5" />
            <path d={`M${l} 118.4 Q${w / 2} ${118.4 + sag * 2} ${r} 118.4`} fill="none" stroke="#d8b878" strokeWidth="5" strokeDasharray="4.4 1.4" />
            {streamers.map((t) => {
                const { x, y } = rope(t);
                return <path key={t} d={`M${x - 3} ${y + 2} h7 l3 9 h-6 l4 9 h-6 l4 10 h-8 l-3 -10 h4 l-4 -9 h5 Z`} fill="#f4eee0" stroke="#a89c84" strokeWidth="0.5" />;
            })}
        </svg>
    );
}

/** Lit windows in the village: a few to each house, some dark. */
const WINDOWS = VILLAGE.flatMap(([x, w, h, tiers], i) => {
    const across = Math.max(2, Math.round(w / 34));
    return Array.from({ length: across * tiers }, (_, k) => {
        const tier = Math.floor(k / across);
        const inset = tier ? w * (0.2 + tier * 0.1) : w * 0.18;
        const y = tier ? 300 - h * 0.45 - (tier * h * 0.55) / tiers + 8 : 300 - h * 0.36;
        return { x: Math.round(x + inset + ((w - inset * 2) * ((k % across) + 0.5)) / across), y: Math.round(y), tier, on: rand(i * 31 + k) > 0.38, warm: Math.round(rand(i * 17 + k + 300) * 10) / 10 };
    }).filter((n) => n.on);
});

/**
 * Chapter IV: a rooftop run. Two skyline layers (castle towers far away, a solid roof line up close)
 * that the Missions section scrolls sideways at different speeds. The section drives the motion
 * (see Projects.tsx); this only draws it.
 */
export function RooftopScene() {
    // far skyline: the village rooftops, taller and repeated
    const far = VILLAGE.map(pagoda).join(" ");
    return (
        <div className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block" aria-hidden>
            {/* solid, so nothing behind (the rising moon) shows through; the haze of distance is in the colours.
                Its base runs down behind the near roof (whose ridge line is 12vh up), so no sky shows between them. */}
            <div className="roof-far absolute bottom-[10vh] left-0 flex h-[38vh] w-[250vw]">
                {[0, 1, 2].map((i) => (
                    <svg key={i} viewBox="0 0 1440 300" preserveAspectRatio="none" className="h-full w-[84vw] shrink-0">
                        <defs>
                            <radialGradient id="window-glow">
                                <stop offset="0" stopColor="#ff9d4a" stopOpacity="0.5" />
                                <stop offset="1" stopColor="#ff9d4a" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <path d={far} fill="none" stroke="rgba(150,190,240,0.28)" strokeWidth="3" />
                        <path d={far} fill="#0a0f20" />
                        {WINDOWS.map((n) => (
                            <g key={`${n.x}-${n.y}`} opacity={(5 + Math.round(n.warm * 5)) / 10}>
                                <ellipse cx={n.x} cy={n.y + 5} rx="17" ry="16" fill="url(#window-glow)" />
                                <rect x={n.x - 4} y={n.y} width="8" height={n.tier ? 7 : 11} fill={n.warm > 0.5 ? "#ffc870" : "#ff9d4a"} />
                                <path d={`M${n.x} ${n.y} v${n.tier ? 7 : 11}`} stroke="#3a1a0a" strokeWidth="1" />
                            </g>
                        ))}
                    </svg>
                ))}
            </div>
            {/* the near roof: a pale ridge line with solid black below it */}
            <div className="roof-near absolute bottom-0 left-0 flex h-[16vh] w-[400vw]">
                {[0, 1, 2, 3].map((i) => (
                    <svg key={i} viewBox="0 0 1440 120" preserveAspectRatio="none" className="h-full w-[100vw] shrink-0">
                        <path d="M0 30 L1440 30 L1440 120 L0 120 Z" fill={SILHOUETTE} />
                        <path d="M0 30 L1440 30" stroke="rgba(255,236,200,0.18)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    </svg>
                ))}
            </div>
        </div>
    );
}

/**
 * The rooftop's solid black carried on below the Missions section, so no sky shows under the ground line
 * as the section scrolls away; it melts into the night before the next chapter card.
 */
export function RooftopGround() {
    return (
        <div
            className="story-only pointer-events-none relative z-10 -mt-px hidden h-[70vh] md:block"
            style={{ background: `linear-gradient(to bottom, ${SILHOUETTE}, ${SILHOUETTE}d9 22%, ${SILHOUETTE}80 48%, ${SILHOUETTE}2e 74%, transparent)` }}
            aria-hidden
        />
    );
}

/**
 * Epilogue: the highest roof in the village, at the far right, with the ninja standing on its ridge
 * looking up at the moon, sword on the back and headband streaming in the wind.
 */
export function EpilogueScene() {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, () => {
                gsap.fromTo(
                    ".epi-tower",
                    { yPercent: 25 },
                    { yPercent: 0, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "center center", scrub: true } },
                );
                gsap.to(".epi-tail", { rotate: -8, transformOrigin: "100% 50%", duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.15 });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    const rim = "rgba(255,236,200,0.18)";
    return (
        <div ref={ref} className="story-only pointer-events-none absolute inset-0 -z-10 hidden overflow-hidden md:block" aria-hidden>
            <svg viewBox="0 0 260 640" preserveAspectRatio="xMaxYMax meet" className="epi-tower absolute bottom-0 right-[2vw] h-[58%] w-auto">
                {/* three-tier tower: walls, then flared roofs */}
                <g fill={SILHOUETTE}>
                    <path d="M40 640 L40 470 L220 470 L220 640 Z" />
                    <path d="M62 432 L62 330 L198 330 L198 432 Z" />
                    <path d="M84 294 L84 210 L176 210 L176 294 Z" />
                </g>
                {/* somebody is home */}
                {[
                    [100, 236, 14, 24], [146, 236, 14, 24],
                    [82, 360, 16, 28], [122, 360, 16, 28], [162, 360, 16, 28],
                    [66, 510, 20, 34], [120, 510, 20, 34], [174, 510, 20, 34],
                ].map(([x, y, w, h]) => (
                    <g key={`${x}-${y}`}>
                        <rect x={x} y={y} width={w} height={h} fill="#ffb45e" opacity="0.85" />
                        <path d={`M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`} stroke="#2a1208" strokeWidth="2" />
                    </g>
                ))}
                {/* roofs catch the moonlight on their top edges */}
                <g fill={SILHOUETTE} stroke={rim} strokeWidth="2">
                    <path d="M8 476 C40 470 70 440 130 432 C190 440 220 470 252 476 L236 488 L24 488 Z" />
                    <path d="M30 336 C60 330 86 300 130 294 C174 300 200 330 230 336 L216 348 L44 348 Z" />
                    {/* the top roof ends in a short flat ridge, wide enough to stand on */}
                    <path d="M54 216 C78 210 98 190 112 176 L148 176 C162 190 182 210 206 216 L192 228 L68 228 Z" />
                </g>
                {/* the ninja on the ridge, facing up toward the moon (up and to the right); at the end of the finale it
                    looks back at the camera (`.epi-eyes`) */}
                {/* where NinjaLeap lands the story's ninja; the drawn one below stands in when that isn't playing */}
                <rect className="epi-seat" x="80" y="176" width="100" height="1" fill="none" />
                <g className="epi-ninja">
                    <g fill={SILHOUETTE} stroke={rim} strokeWidth="1.5">
                        {/* katana strapped across the back, drawn first so the body hides it: only the wrapped hilt (over
                            the shoulder, behind the head) and the scabbard's end (below the far hip) show */}
                        <path d="M139 135 L117.4 101.6" fill="none" strokeWidth="6" strokeLinecap="round" />
                        <path d="M139 135 L117.4 101.6" fill="none" stroke={SILHOUETTE} strokeWidth="3.6" strokeLinecap="round" />
                        <ellipse cx="116.4" cy="99.7" rx="4" ry="1.5" transform="rotate(-57 116.4 99.7)" strokeWidth="1" />
                        <path d="M115.5 98.1 L110.6 90.4" fill="none" stroke="#2a1d14" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M114.2 95.8 L112.8 95.2 M112.7 93.4 L111.3 92.8" fill="none" stroke="#7a1015" strokeWidth="1" />
                        {/* legs (a slight bend at the knee) and feet, planted flat on the top roof's ridge (y 176) */}
                        <path d="M122.4 173.4 L118 150 L124 128 M138 173.4 L140 150 L134 128" fill="none" stroke={SILHOUETTE} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M122.6 173.6 L116.8 173.8 M137.8 173.6 L143.8 173.8" fill="none" stroke={SILHOUETTE} strokeWidth="4.4" strokeLinecap="round" />
                        {/* body, a touch broader at the shoulders */}
                        <path d="M118 130 C115 112 118.6 97.4 130 93.6 C141.4 97.4 145 112 141 130 Z" />
                        <circle cx="133" cy="84" r="9" />
                        {/* far arm, bent a little, with a fist */}
                        <path d="M128 102 L121.6 111 L118.4 119.4" fill="none" stroke={SILHOUETTE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="118" cy="121" r="3" fill={SILHOUETTE} stroke="none" />
                        {/* throwing arm, resting at the side (pointing 76deg, down and a little forward): rotates about the
                            shoulder (138,102), the centre of its invisible pivot box */}
                        <g className="epi-arm">
                            <rect x="76" y="40" width="124" height="124" fill="none" stroke="none" />
                            <path d="M138 102 L141.8 112.4 L143 121.6" fill="none" stroke={SILHOUETTE} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                            <circle className="epi-hand" cx="143.5" cy="123.5" r="3.2" fill={SILHOUETTE} stroke="none" />
                            {/* the kunai it catches, held by the handle, point outward along the arm */}
                            <g className="epi-held" opacity="0" stroke="none" transform="translate(143.5 123.5) rotate(76) scale(0.5) translate(-31 -15)">
                                <KunaiShape />
                            </g>
                        </g>
                    </g>
                    <path className="epi-tail" d="M126 82 C114 80 102 86 88 82" stroke="#c4161c" strokeWidth="2.6" fill="none" strokeLinecap="round" />
                    <path className="epi-tail" d="M126 85 C116 88 106 94 92 94" stroke="#c4161c" strokeWidth="2" fill="none" strokeLinecap="round" />
                    {/* eyes, for when it turns its head back to the camera */}
                    <g className="epi-eyes" opacity={0} stroke="#ffd9a8" strokeWidth="1.2" strokeLinecap="round">
                        <path d="M128.6 83.6 L131.2 84" />
                        <path d="M134.8 84 L137.4 83.6" />
                    </g>
                </g>
                {/* the point the Contact finale centres and zooms on: the ninja's chest */}
                <circle className="epi-focus" cx="130" cy="128" r="1" fill="none" />
            </svg>
        </div>
    );
}

/**
 * A kunai with the sent letter rolled up and tied around its handle, pointing right in a 100x30 box
 * (handle centre at x=31). Parts for the packing animation: `.k-steel`, `.k-scroll`, `.k-tie`.
 */
export function KunaiShape() {
    return (
        <>
            <g className="k-steel">
                <circle cx="10" cy="15" r="6" fill="none" stroke="#9aa3ad" strokeWidth="3" />
                {/* the grip runs unbroken from the ring to the blade, light enough to be seen against the night */}
                <rect x="14.5" y="11.5" width="33" height="7" rx="1.5" fill="#8a6240" />
                <rect x="14.5" y="11.5" width="33" height="2.4" rx="1.2" fill="#b98a5c" />
                {[16, 21, 26, 31, 36, 40].map((x) => (
                    <path key={x} d={`M${x} 11.5 L${x + 3} 18.5`} stroke="#7a1015" strokeWidth="1.5" />
                ))}
                <polygon points="46,15 60,5 99,15 60,25" fill="#aeb7c0" />
                <polygon points="46,15 60,5 99,15" fill="#e8edf2" />
                <path d="M49 15 L96 15" stroke="#7d8790" strokeWidth="1" />
                <rect x="44" y="9.5" width="5" height="11" rx="1.5" fill="#d9a441" />
            </g>
            <g className="k-scroll">
                <rect x="21" y="6" width="20" height="18" rx="3" fill="#ece6da" />
                <rect x="21" y="7" width="20" height="4" rx="2" fill="#fffaf0" opacity="0.8" />
                <ellipse cx="21.5" cy="15" rx="2.5" ry="9" fill="#cbbfa8" />
            </g>
            <rect className="k-tie" x="29" y="5" width="4" height="20" rx="1" fill="#c4161c" />
        </>
    );
}
