"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA, pushIn } from "@/lib/camera";
import { leetcode, profile } from "@/data/content";
import { useStoryMode } from "@/lib/story";
import { ScrubText, TiltCard } from "@/components/ui/motion";
import { Hanko, SectionHeader, Shuriken } from "@/components/ui/ninja";
import { OriginScene } from "@/components/story/scenes";

/** Thick brush strokes, zig-zagging down the frame, that together paint the whole portrait in. */
const BRUSH_STROKES = [
    "M-40 30 C90 0 260 60 440 20",
    "M440 110 C300 140 120 80 -40 130",
    "M-40 210 C120 180 280 250 440 200",
    "M440 300 C280 330 110 270 -40 310",
    "M-40 400 C110 370 290 440 440 390",
    "M440 490 C300 520 120 460 -40 500",
];

/** Story mode: the photo is painted onto the paper with brush strokes, scrubbed to scroll. */
function PaintedPortrait() {
    return (
        <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="story-only absolute inset-0 h-full w-full" role="img" aria-label={profile.name}>
            <defs>
                <filter id="portrait-brush" x="-10%" y="-10%" width="120%" height="120%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="11" result="n" />
                    <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
                </filter>
                <mask id="portrait-mask" maskUnits="userSpaceOnUse" x="-50" y="-50" width="500" height="600">
                    <g filter="url(#portrait-brush)" fill="none" stroke="#fff" strokeWidth="150" strokeLinecap="round">
                        {BRUSH_STROKES.map((d) => (
                            <path key={d} className="portrait-stroke" d={d} />
                        ))}
                    </g>
                </mask>
            </defs>
            <image
                href={profile.photo}
                width="400"
                height="500"
                preserveAspectRatio="xMidYMin slice"
                mask="url(#portrait-mask)"
                style={{ filter: "grayscale(35%)" }}
            />
        </svg>
    );
}

export function About() {
    const root = useRef<HTMLElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                // The portrait swings in out of the depths, a solid panel (its sides are the stacked layers behind it)
                gsap.fromTo(
                    ".about-slab",
                    { rotationY: 78, rotationX: 14, z: -900 },
                    { rotationY: 0, rotationX: 0, z: 0, ease: "power2.out", scrollTrigger: { trigger: ".about-stage", start: "top bottom", end: "top 14%", scrub: 0.6 } },
                );
                if (story) {
                    // Each brush stroke sweeps across in turn as the portrait scrolls up the screen
                    const tl = gsap.timeline({
                        scrollTrigger: { trigger: ".about-frame", start: "top 85%", end: "center 40%", scrub: 0.8 },
                    });
                    gsap.utils.toArray<SVGPathElement>(".portrait-stroke").forEach((p, i) => {
                        const len = p.getTotalLength();
                        tl.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: "power1.inOut", duration: 1 }, i * 0.7);
                    });
                    return;
                }
                // Photo parallax inside its frame
                gsap.fromTo(
                    ".about-photo",
                    { yPercent: -10, scale: 1.2 },
                    {
                        yPercent: 10,
                        scale: 1.08,
                        ease: "none",
                        scrollTrigger: { trigger: ".about-frame", start: "top bottom", end: "bottom top", scrub: true },
                    },
                );
                // Ink wash reveal: the frame bleeds in from top to bottom
                gsap.from(".about-frame", {
                    clipPath: "inset(0% 0% 100% 0%)",
                    duration: 1.4,
                    ease: "expo.inOut",
                    scrollTrigger: { trigger: ".about-frame", start: "top 85%" },
                });
            });
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    /**
     * Story mode, closing shot: the chapter holds while the portrait and text fade, and the camera pushes in on
     * the meditating ninja until they sit in the middle of the screen while the sun sets behind the cliff; at the
     * end of the push, with the sun gone, they open their eyes. (The same move the Contact finale makes on the tower.)
     */
    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add(CAMERA_MEDIA, () => {
                const sec = root.current!;
                const scene = sec.querySelector<HTMLElement>(".origin-scene");
                const svg = sec.querySelector<SVGSVGElement>(".origin-svg");
                const focus = sec.querySelector(".origin-focus");
                const eyes = sec.querySelector(".origin-eyes");
                const sunset = sec.querySelector(".origin-sunset");
                const glow = sec.querySelector(".origin-sun-glow");
                if (!scene || !svg || !focus || !eyes || !sunset || !glow) return;
                const done = pushIn({
                    section: sec,
                    target: svg,
                    focus,
                    content: sec.querySelector<HTMLElement>(".about-content"),
                    zoom: 3.6,
                    atY: 0.56,
                    onProgress: (e, p) => {
                        // lift the scene's fade-out mask as the ninja comes up into the frame, keeping a soft fade
                        // along the bottom of the screen so that, when the section scrolls away, the zoomed cliff
                        // and sun glow melt into the sky instead of ending in a hard line
                        const m = `linear-gradient(to bottom, #000 calc(${88 + 12 * e}% - ${30 * e}vh), transparent calc(100% - ${2 * e}vh))`;
                        scene.style.maskImage = m;
                        scene.style.webkitMaskImage = m;
                        // the sun sinks behind the cliff with the camera, gone below the ridge as the eyes open;
                        // its glow dims as it goes, leaving a faint afterglow over the edge
                        // (on raw progress, so it goes down at a steady pace while the camera eases in)
                        const set = gsap.utils.clamp(0, 1, (p - 0.12) / 0.76);
                        gsap.set(sunset, { y: 140 * set });
                        gsap.set(glow, { opacity: 1 - 0.75 * set });
                        gsap.set(eyes, { opacity: gsap.utils.clamp(0, 1, (p - 0.82) / 0.1) });
                    },
                });
                return () => {
                    done();
                    scene.style.maskImage = scene.style.webkitMaskImage = "";
                    gsap.set(eyes, { opacity: 0 });
                    gsap.set([sunset, glow], { clearProps: "all" });
                };
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    return (
        // The closing shot pins the section, wrapping it in a spacer; this wrapper keeps that out of React's way
        <div className="about-wrap">
            <section id="about" ref={root} className="relative z-10 overflow-x-clip px-6 py-32 sm:py-40 story:md:max-lg:pb-[30rem]">
                {/* (in story mode the text keeps to the top, clear of the ninja sitting on the cliff below it) */}
                <OriginScene />
                <div className="about-content mx-auto grid max-w-7xl items-center gap-16 story:items-start lg:grid-cols-[5fr_7fr] lg:gap-24">
                    <div className="about-stage mx-auto w-full max-w-md [perspective:1200px]">
                    <div className="about-slab [transform-style:preserve-3d]">
                    <TiltCard max={14}>
                        {Array.from({ length: 7 }, (_, i) => (
                            <span
                                key={i}
                                className="pointer-events-none absolute -inset-1 bg-[#1a100b]"
                                style={{ transform: `translateZ(${-(i + 1) * 5}px)`, filter: `brightness(${1.25 - i * 0.12})` }}
                                aria-hidden
                            />
                        ))}
                        <div className="about-frame relative aspect-[4/5] overflow-hidden bg-white/5 story:bg-[#cfc3aa]">
                            <Image
                                src={profile.photo}
                                alt={profile.name}
                                fill
                                sizes="(min-width: 768px) 40vw, 90vw"
                                className="about-photo classic-only object-cover object-[50%_15%] grayscale-[35%] will-change-transform"
                            />
                            <PaintedPortrait />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/80 via-transparent to-transparent" />
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(5,5,5,0.7))]" />
                        </div>
                        {/* Torn ink-brush frame over the photo edges */}
                        <div className="pointer-events-none absolute -inset-2 border-[14px] border-[#050505] [filter:url(#ink-rough)]" aria-hidden />
                        <div className="absolute -right-2 -top-4 origin-top-right scale-75 [transform:translateZ(60px)] sm:-right-5 sm:-top-5 sm:scale-100">
                            <Hanko size={92} rotate={-8} stamp>
                                <Shuriken size={52} />
                            </Hanko>
                        </div>
                    </TiltCard>
                    </div>
                    </div>

                    <div>
                        <SectionHeader number="01" label="The Shinobi" title="I build for the web." className="mb-10" />
                        <ScrubText text={profile.about} className="text-2xl font-medium leading-snug text-white sm:text-3xl" />
                        <a
                            href={leetcode.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`LeetCode profile: ${leetcode.stats.map((s) => `${s.label} ${s.value}`).join(", ")}`}
                            className="group mt-10 inline-flex flex-wrap gap-x-6 gap-y-4"
                        >
                            {leetcode.stats.map((s) => (
                                <span key={s.label} className="flex flex-col gap-1">
                                    <span className="text-2xl font-black tracking-tight text-white transition-colors group-hover:text-amber-300 sm:text-3xl">{s.value}</span>
                                    <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-white/60">{s.label}</span>
                                </span>
                            ))}
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
}
