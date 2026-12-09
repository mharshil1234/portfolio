"use client";

import { useRef } from "react";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_EASE, CAMERA_MEDIA } from "@/lib/camera";
import { chapterFor, type Chapter } from "@/data/content";
import { pagoda, SILHOUETTE, VILLAGE } from "@/components/story/scenes";

const RIM = "rgba(255,236,200,0.2)";
const HORIZON = 250;

/** Where each chapter's place sits along the horizon (x in the 1440-wide frame), left to right. */
const STOPS: { id: Chapter["id"]; x: number }[] = [
    { id: "about", x: 150 },
    { id: "skills", x: 445 },
    { id: "clubs", x: 765 },
    { id: "projects", x: 1060 },
    { id: "contact", x: 1300 },
];

/**
 * The closing shot, under the finale: the camera starts where the finale left it (tight on the ninja on the
 * tower) and pulls all the way back until the whole journey stands on one horizon: the cliff, the dojo, the
 * village, the rooftops and the tower, with a path walked between them. Each place jumps to its chapter.
 */
export function Journey() {
    const ref = useRef<HTMLDivElement>(null);
    const lenis = useLenis();

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(CAMERA_MEDIA, () => {
                const path = ref.current!.querySelector<SVGPathElement>(".journey-path")!;
                const len = path.getTotalLength();
                const cam = ref.current!.querySelector<HTMLElement>(".journey-cam")!;
                /** The tower's ninja, (1300, 150) in the drawing (full width, its bottom 40px up from the camera's). */
                const origin = () => {
                    const w = cam.offsetWidth;
                    return `${(1300 / 1440) * 100}% ${cam.offsetHeight - 40 - ((300 - 150) / 1440) * w}px`;
                };
                gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } })
                    .fromTo(cam, { scale: 5, transformOrigin: origin }, { scale: 1, transformOrigin: origin, ease: CAMERA_EASE, duration: 1 }, 0)
                    .fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: "power1.inOut", duration: 0.6 }, 0.4)
                    .fromTo(".journey-stop", { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.2 }, 0.75);
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    const go = (id: string) => {
        const el = document.getElementById(id);
        if (el) lenis?.scrollTo(el, { duration: 2.2 });
    };

    // a little village for the clans: the chapter's rooftops at a fifth of the size
    const village = VILLAGE.map(pagoda).join(" ");

    return (
        <div ref={ref} className="story-only relative mx-auto mb-10 hidden h-[52vh] max-w-7xl overflow-hidden md:block">
            <p className="absolute left-0 top-0 z-10 font-mono text-[11px] uppercase tracking-[0.35em] text-white/40">The journey so far</p>
            {/* the camera, scaled about the tower's ninja (where the finale's zoom ended) */}
            <div className="journey-cam absolute inset-0">
                <svg viewBox="0 0 1440 300" className="absolute inset-x-0 bottom-10 w-full overflow-visible" aria-hidden>
                    {/* low sun behind the cliff, moon above the tower: dusk to night, left to right */}
                    <circle cx="190" cy="226" r="44" fill="#ff8a3d" opacity="0.28" />
                    <circle cx="1352" cy="64" r="26" fill="#f3ead8" opacity="0.85" />

                    <g fill={SILHOUETTE} stroke={RIM} strokeWidth="1.5">
                        {/* I: the cliff, with the ninja meditating at its edge */}
                        <path d="M40 300 L40 222 L230 224 C250 226 262 236 268 248 L268 300 Z" />
                        <path d="M196 224 C198 216 220 216 222 224 Z" />
                        <path d="M203 220 C202 210 205 204 209 203 C213 204 216 210 215 220 Z" />
                        <circle cx="209" cy="198" r="4" />

                        {/* II: the dojo, lanterns at the eaves */}
                        <path d="M372 300 L372 208 L518 208 L518 300 Z" />
                        <path d="M350 212 C380 206 404 184 445 178 C486 184 510 206 540 212 L528 222 L362 222 Z" />

                        {/* III: the village */}
                        <g transform="translate(620 190) scale(0.2)">
                            <path d={village} strokeWidth="7.5" />
                        </g>

                        {/* IV: the rooftops, a castle beyond */}
                        <path d="M1040 300 L1040 176 L1080 176 L1080 300 Z" />
                        <path d="M1024 182 C1040 178 1050 160 1060 156 C1070 160 1080 178 1096 182 L1088 190 L1032 190 Z" />
                        <path d="M950 300 L950 236 L1170 236 L1170 300 Z" />
                        <path d="M940 240 L1180 240 L1172 232 L948 232 Z" />

                        {/* Epilogue: the tower, the ninja on its ridge */}
                        <path d="M1262 300 L1262 236 L1338 236 L1338 300 Z" />
                        <path d="M1272 222 L1272 186 L1328 186 L1328 222 Z" />
                        <path d="M1248 240 C1264 236 1280 222 1300 218 C1320 222 1336 236 1352 240 L1344 246 L1256 246 Z" />
                        <path d="M1260 190 C1274 186 1288 170 1300 166 C1312 170 1326 186 1340 190 L1332 196 L1268 196 Z" />
                        <path d="M1297 166 L1296 156 M1303 166 L1304 156" fill="none" stroke={SILHOUETTE} strokeWidth="2.4" strokeLinecap="round" />
                        <path d="M1295 157 C1294 150 1297 145 1300 144 C1303 145 1306 150 1305 157 Z" />
                        <circle cx="1300.5" cy="140" r="3.2" />
                    </g>
                    <path d="M1298 139.5 C1293 139 1289 141 1284 140" stroke="#c4161c" strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    {/* the dojo's lanterns */}
                    {[392, 445, 498].map((x) => (
                        <circle key={x} cx={x} cy="230" r="4" fill="#ff7a2b" opacity="0.9" />
                    ))}

                    {/* the horizon, and the path walked from one chapter to the next */}
                    <path d={`M0 ${HORIZON + 50} L1440 ${HORIZON + 50}`} stroke={RIM} strokeWidth="1.5" />
                    <path
                        className="journey-path"
                        d="M209 228 C300 280 380 290 445 292 C560 292 640 280 765 286 C880 292 960 290 1060 288 C1160 286 1230 280 1300 250"
                        fill="none"
                        stroke="#fb923c"
                        strokeWidth="2"
                        strokeDasharray="6 8"
                        strokeLinecap="round"
                        opacity="0.75"
                    />
                </svg>
            </div>

            {/* the places, as links back to their chapters */}
            <ul className="absolute inset-x-0 bottom-0 z-10">
                {STOPS.map((s) => {
                    const c = chapterFor(s.id);
                    return (
                        <li key={s.id} className="journey-stop absolute bottom-0 -translate-x-1/2" style={{ left: `${(s.x / 1440) * 100}%` }}>
                            <button
                                onClick={() => go(s.id)}
                                className="group flex flex-col items-center gap-0.5 whitespace-nowrap rounded-sm px-2 py-1 text-center transition-colors hover:bg-white/5"
                            >
                                <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-seal">{c.numeral}</span>
                                <span className="text-sm font-bold text-white/70 transition-colors group-hover:text-white">{c.title}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
