"use client";

import Image from "next/image";
import { useRef } from "react";
import { FiCalendar, FiExternalLink, FiGithub, FiLinkedin } from "react-icons/fi";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA } from "@/lib/camera";
import { useStoryMode } from "@/lib/story";
import { clubs, clubStart, type Club } from "@/data/content";
import { Magnetic } from "@/components/ui/motion";
import { SectionHeader } from "@/components/ui/ninja";
import { GitGraph, graphX } from "@/components/story/GitGraph";
import { createFlightSky, type Rail } from "@/components/story/flightSky";
import { stops } from "@/components/ninja/stops";
import { drawNinja, ninjaAtRest } from "@/components/story/ninja3d";
import { ToriiGate } from "@/components/story/scenes";
import { rand } from "@/components/story/stage";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_KANJI = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
const COUNT_KANJI = ["壱", "弐", "参", "肆", "伍"];

/* The flight, in CSS pixels of depth */
/** Depth between two months. */
const MONTH_DEPTH = 650;
/** Months between two torii gates. */
const GATE_EVERY = 2;
/** The first gate, for the month the rewind starts from, stands this many months in: just ahead of the leaping ninja. */
const FIRST_GATE = 0.3;
/** The stage's perspective: how far the camera sits in front of the screen plane. */
const PERSPECTIVE = 900;

/** Width of the drawing of a gate landed on (the others are 400): wide enough to write a club under. */
const WIDE_SPAN = 760;

/** The ninja's size on a wide gate, next to the size on the cliff. */
const GATE_NINJA = 0.85;
/**
 * Where the middle of a wide gate goes: at 59% of the screen, or lower if the ninja on its roof (1.95 times its size
 * tall) would reach the navbar, which comes back when scrolling up. The roof is 0.2034 gate widths above the middle.
 */
const GATE_TOP = `calc(59vh + max(0px, 84px + ${1.95 * GATE_NINJA} * clamp(90px, 13.5vh, 150px) - (59vh - 0.2034 * min(94vw, 150vh))))`;

/** How many months back each club started: the ninja sets out from the first and lands on the others. */
const STOPS = clubs.map((c) => clubStart(clubs[0]) - clubStart(c));
const MONTHS_BACK = STOPS[STOPS.length - 1];

/** What the date says at some of its rows: the present first, then the month each club was joined. */
const MOMENTS = [{ row: 0, text: "Now at", club: clubs[0] }, ...clubs.map((club, i) => ({ row: STOPS[i] + 1, text: "Joined", club }))];

/** 0 at a stop, 1 well clear of them all. */
const clearOfStops = (k: number) => {
    const t = Math.min(1, ...STOPS.map((s) => Math.abs(k - s) / 2.4));
    return t * t * (3 - 2 * t);
};

/** The winding path, `k` months back: how far off the middle it runs, in vw and vh. Straight at every stop. */
const pathAt = (k: number) => {
    const ease = clearOfStops(k);
    const round = (n: number) => Math.round(n * 100) / 100;
    return { x: round(Math.sin(k * 0.68) * 17 * ease), y: round(Math.sin(k * 0.42 + 1) * 9 * ease) };
};

function clubLinks(club: Club) {
    return [
        { href: club.website, icon: <FiExternalLink />, label: "Website" },
        { href: club.github, icon: <FiGithub />, label: "GitHub" },
        { href: club.linkedin, icon: <FiLinkedin />, label: "LinkedIn" },
    ].filter((l): l is typeof l & { href: string } => Boolean(l.href));
}

function LinkRow({ club, className = "" }: { club: Club; className?: string }) {
    const links = clubLinks(club);
    if (!links.length) return null;
    return (
        <div className={`flex gap-3 ${className}`}>
            {links.map((l) => (
                <Magnetic key={l.label}>
                    <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${club.name} ${l.label}`}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-lg transition-colors hover:bg-white hover:text-black"
                    >
                        {l.icon}
                    </a>
                </Magnetic>
            ))}
        </div>
    );
}

/** The club's crest: its logo on a paper disc, or its initials without one. */
function Crest({ club, size }: { club: Club; size: number }) {
    return (
        <div
            className="relative flex shrink-0 items-center justify-center rounded-full bg-paper p-2.5 shadow-[0_0_0_4px_rgba(255,255,255,0.08)]"
            style={{ width: size, height: size }}
        >
            {club.image ? (
                <div className="relative h-full w-full">
                    <Image src={club.image} alt={`${club.name} logo`} fill sizes={`${size}px`} loading="eager" className="object-contain" />
                </div>
            ) : (
                <span className="font-black tracking-tight text-ink" style={{ fontSize: size * 0.3 }} aria-hidden>
                    {club.initials}
                </span>
            )}
        </div>
    );
}

/** A nobori war banner (the plain layout): unfurls downward as it scrolls into view, then sways on its pole. */
function ClanBanner({ club, index }: { club: Club; index: number }) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 95%" }, delay: index * 0.08 })
                    .from(".banner-cloth", { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "power3.out" })
                    .from(".banner-content > *", { opacity: 0, y: 10, stagger: 0.04, duration: 0.3 }, 0.2);
                gsap.to(".banner-sway", {
                    rotate: index % 2 ? -0.8 : 0.8,
                    skewY: index % 2 ? 0.4 : -0.4,
                    transformOrigin: "0% 0%",
                    duration: 3 + index,
                    ease: "sine.inOut",
                    yoyo: true,
                    repeat: -1,
                });
            });
            return () => mm.revert();
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className="relative pl-4">
            {/* pole + crossbar */}
            <div className="rod absolute -bottom-10 left-0 top-0 w-3 rounded-full" />
            <div className="rod-h absolute left-0 right-2 top-0 z-10 h-3 rounded-full" />
            <div className="absolute -left-1 -top-3 z-10 h-5 w-5 rounded-full bg-gradient-to-br from-amber-300 to-amber-700" />

            <div className="banner-sway pt-3">
                <article
                    className="banner-cloth relative overflow-hidden bg-[#111] pb-14 [clip-path:polygon(0_0,100%_0,100%_100%,50%_93%,0_100%)]"
                    style={{ boxShadow: `inset 6px 0 0 ${club.accent}` }}
                >
                    <div className="relative flex h-32 items-center justify-center" style={{ background: `${club.accent}26` }}>
                        <Crest club={club} size={80} />
                    </div>

                    <div className="banner-content relative px-8 pt-8 sm:px-10">
                        <span className="inline-flex items-center gap-1.5 rounded-sm border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
                            <FiCalendar />
                            {club.period}
                        </span>
                        <h3 className="mt-5 text-3xl font-black tracking-tight">{club.name}</h3>
                        <p className="mt-1 text-sm font-semibold" style={{ color: club.accent }}>
                            {club.role}
                        </p>
                        <ul className="mt-4 space-y-2 leading-relaxed text-white/70">
                            {club.highlights.map((h) => (
                                <li key={h} className="flex gap-3">
                                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rotate-45" style={{ background: club.accent }} />
                                    {h}
                                </li>
                            ))}
                        </ul>
                        <LinkRow club={club} className="mt-8" />
                    </div>
                </article>
            </div>
        </div>
    );
}

/**
 * Story mode: the path flown backwards, in four acts on one pinned, scroll-scrubbed stage.
 *  1. NOW: the newest club's name flies in out of the depths and its work spins in as cards; the ninja waits
 *     on a cliff edge. The date says "Present", then rolls to the month it was joined.
 *  2. LEAP: the cards blow apart past the camera, the cliff falls away, the gate of the month it was joined drops
 *     into place, and the ninja crouches, leaps, turns its back to us and dives through it. One unbroken move.
 *  3. FLIGHT: the camera follows it back down the git history, along the glowing branch lines and through the
 *     torii gates, while the date rolls back.
 *  4. ARRIVAL: at the commit where a branch forks off main, a somersault onto a wide gate with that club written
 *     under it. Then it leaps again, until the first commit of all.
 * The gates and texts are CSS 3D; the sky behind and the ninja in front are canvases sharing the same camera.
 */
function JourneyFlight() {
    const root = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    const now = clubs[0];
    const end = MONTHS_BACK * MONTH_DEPTH;

    // the gates flown through on the way to each stop, not so close that they would hide it
    const first = { n: clubStart(now), z: -FIRST_GATE * MONTH_DEPTH, ...pathAt(FIRST_GATE), first: true };
    const later = STOPS.slice(1).flatMap((stop, i) => {
        const from = STOPS[i];
        const count = Math.max(0, Math.ceil((stop - from - 1) / GATE_EVERY) - 1);
        return Array.from({ length: count }, (_, j) => {
            const k = from + (j + 1) * GATE_EVERY;
            return { n: clubStart(now) - k, z: -k * MONTH_DEPTH, ...pathAt(k), first: false };
        });
    });
    const gates = [first, ...later];

    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add(CAMERA_MEDIA, () => {
                const el = root.current!;
                const q = gsap.utils.selector(el);
                const world = q(".jt-world")[0] as HTMLElement;
                const reel = q(".jt-reel")[0] as HTMLElement;
                const moments = q(".jt-moment") as HTMLElement[];
                const glow = q(".jt-glow")[0] as HTMLElement;
                const landings = q(".jt-stop") as HTMLElement[];
                const head = q(".gg-head")[0] as HTMLElement;
                const fly = q(".jt-fly") as HTMLElement[];
                const depth = fly.map((f) => Number(f.dataset.z));
                // the wide gates go sooner: they are off the screen earlier, and huge that close
                const opening = fly.map((f) => f.classList.contains("jt-first"));
                const wide = fly.map((f) => f.classList.contains("jt-stop"));
                const skyCanvas = q(".jt-sky")[0] as HTMLCanvasElement;
                const ninjaCanvas = q(".jt-ninja")[0] as HTMLCanvasElement;
                const skyCtx = skyCanvas.getContext("2d")!;
                const ninjaCtx = ninjaCanvas.getContext("2d")!;
                const clamp = gsap.utils.clamp;

                const W = () => el.clientWidth;
                const H = () => el.clientHeight;

                // What the timeline drives; `draw` turns it into a frame.
                // (`past`: 0 while the date says "Present", 1 once it has rolled to the first month)
                const cam = { z: 0, reveal: 0, wind: 0, past: 0, gate: 0 };
                const nj = ninjaAtRest();

                let sky: ReturnType<typeof createFlightSky>;
                let horizon: CanvasGradient;
                const measure = () => {
                    const [w, h] = [W(), H()];
                    skyCanvas.width = w;
                    skyCanvas.height = h;
                    horizon = skyCtx.createLinearGradient(0, h * 0.72, 0, h);
                    horizon.addColorStop(0, "rgba(0,0,0,0)");
                    horizon.addColorStop(1, "#000");
                    const ratio = Math.min(2, window.devicePixelRatio || 1);
                    ninjaCanvas.width = w * ratio;
                    ninjaCanvas.height = h * ratio;
                    const along = (z: number) => {
                        const at = pathAt(-z / MONTH_DEPTH);
                        return { x: (at.x * w) / 100, y: (at.y * h) / 100 };
                    };
                    const clouds = Array.from({ length: Math.round(end / 120) }, (_, i) => {
                        // two in three make the sea of cloud below, the rest hang in the sky
                        const sea = i % 3 !== 0;
                        const z = -(200 + rand(i) * (end + 2600));
                        return {
                            x: (rand(i + 50) - 0.5) * w * (sea ? 2.6 : 3),
                            y: h * (sea ? 0.52 + rand(i + 90) * 0.3 : -0.65 + rand(i + 90) * 0.75),
                            z,
                            w: w * (sea ? 0.6 + rand(i + 130) * 0.5 : 0.35 + rand(i + 130) * 0.3),
                        };
                    });
                    const lanterns = Array.from({ length: Math.round(end / 200) }, (_, i) => {
                        const z = -(400 + rand(i + 250) * (end - 1400));
                        const at = along(z);
                        return {
                            x: at.x + (i % 2 ? -1 : 1) * w * (0.25 + rand(i + 170) * 0.4),
                            y: at.y + (rand(i + 210) - 0.55) * h * 0.8,
                            z,
                            w: 150 + rand(i + 290) * 90,
                        };
                    });
                    // the branches, running under the ninja: main in the middle, the others beside it until they fork off
                    const root = clubs.length - 1;
                    const rails: Rail[] = clubs.map((c, i) => {
                        const fork = STOPS[i] + (i === 0 ? 1.8 : 0);
                        const side = i === root ? 0 : (i % 2 ? 1 : -1) * w * 0.085;
                        const at = (k: number) => {
                            const p = along(-Math.max(0, k) * MONTH_DEPTH);
                            const t = clamp(0, 1, (fork - k) / 1.6);
                            return { x: p.x + side * t * t * (3 - 2 * t), y: p.y + h * 0.33, z: -k * MONTH_DEPTH };
                        };
                        const steps = Math.round((fork + 1.1) * 6);
                        return {
                            colour: c.accent,
                            points: Array.from({ length: steps + 1 }, (_, s) => at(-1.1 + ((fork + 1.1) * s) / steps)),
                            commits: [
                                { ...at(fork), big: true },
                                ...(i === root ? Array.from({ length: fork }, (_, k) => at(k)) : []),
                            ],
                        };
                    });
                    sky = createFlightSky(clouds, lanterns, rails, rand);
                };
                measure();

                const draw = (time: number) => {
                    const [w, h] = [W(), H()];
                    const k = cam.z / MONTH_DEPTH;
                    const at = pathAt(k);
                    const ahead = pathAt(Math.min(MONTHS_BACK, k + 0.6));
                    // which way the path is turning: the camera tilts a little with it, the ninja a lot, and both level out at a stop
                    const turn = clamp(-1, 1, (ahead.x - at.x) / 5) * Math.min(1, clearOfStops(k) * 3) * cam.reveal;
                    const roll = -turn * 3.5;
                    const [x, y] = [(at.x * w) / 100, (at.y * h) / 100];

                    world.style.transform = `rotateZ(${roll}deg) translate3d(${-x}px,${-y}px,${cam.z}px)`;
                    fly.forEach((f, i) => {
                        const d = depth[i] + cam.z;
                        const o = Math.min(clamp(0, 1, (d + 5200) / 2600), clamp(0, 1, wide[i] ? (560 - d) / 150 : (PERSPECTIVE * 0.9 - d) / 110)) * (opening[i] ? cam.gate : cam.reveal);
                        f.style.opacity = String(o);
                        f.style.visibility = o > 0.001 ? "visible" : "hidden";
                    });

                    // the reel leaves the present, then rests on each month and rolls quickly to the next
                    const month = Math.floor(k);
                    const rolled = cam.past + month + gsap.parseEase("power2.inOut")(clamp(0, 1, (k - month - (month ? 0.3 : 0.6)) / 0.4)); // (the first waits for its gate)
                    reel.style.transform = `translate3d(0,${-rolled * (reel.firstElementChild as HTMLElement).offsetHeight}px,0)`;
                    // and what happened then rolls in with its month
                    moments.forEach((m, i) => {
                        const off = MOMENTS[i].row - rolled;
                        m.style.opacity = String(clamp(0, 1, 1 - Math.abs(off) * 2.2));
                        m.style.transform = `translate3d(0,${clamp(-1, 1, off) * 28}px,0)`;
                    });
                    glow.style.opacity = String(cam.reveal * (0.15 + 0.85 * (end ? cam.z / end : 1)));

                    head.style.left = `${graphX(clubStart(now) - k)}%`;

                    skyCtx.clearRect(0, 0, w, h);
                    sky(skyCtx, { width: w, height: h, perspective: PERSPECTIVE, x, y, z: cam.z, roll, reveal: cam.reveal, wind: cam.wind });
                    skyCtx.globalCompositeOperation = "destination-out";
                    skyCtx.globalAlpha = 1;
                    skyCtx.fillStyle = horizon;
                    skyCtx.fillRect(0, h * 0.72, w, h * 0.28);
                    skyCtx.globalCompositeOperation = "source-over";

                    const ratio = ninjaCanvas.width / w;
                    ninjaCtx.setTransform(1, 0, 0, 1, 0, 0);
                    ninjaCtx.clearRect(0, 0, ninjaCanvas.width, ninjaCanvas.height);
                    ninjaCtx.setTransform(ratio, 0, 0, ratio, ninjaCanvas.width / 2, ninjaCanvas.height / 2);
                    // (before the timeline starts its opening values aren't on `nj` yet)
                    const waiting = tl.progress() === 0;
                    Object.assign(
                        stops.path,
                        waiting ? { x: -W() * 0.3, y: cliffTop() + H() * 0.2, size: size(), yaw: 58 } : { x: nj.x, y: nj.y, size: nj.size, yaw: nj.yaw % 360 },
                    );
                    if (stops.path.away) return;
                    drawNinja(
                        ninjaCtx,
                        {
                            ...nj,
                            x: nj.x + turn * w * 0.05 * nj.fly,
                            y: nj.y + Math.sin(time * 1.7) * 7 * nj.fly,
                            bank: nj.bank + turn * 24 * nj.fly,
                            yaw: nj.yaw - turn * 16 * nj.fly,
                        },
                        time,
                    );
                };

                const cliffTop = () => H() * 0.31;
                const size = () => clamp(90, 150, H() * 0.135);
                const onGate = () => size() * GATE_NINJA;
                // the middle of a wide gate's roof, once the camera has reached it
                const roof = (gate: HTMLElement) => gate.offsetTop - H() / 2 - gate.offsetHeight / 2 + (gate.offsetWidth * 20) / WIDE_SPAN;

                const F = 2.85; // the camera starts to move

                const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
                // 1. NOW
                tl.set(nj, { x: () => -W() * 0.3, size }, 0)
                    .fromTo(".jt-cliff", { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: "power2.out" }, 0)
                    .fromTo(nj, { y: () => cliffTop() + H() * 0.2 }, { y: cliffTop, duration: 0.6, ease: "power2.out" }, 0)
                    .to(".jt-hint", { opacity: 0, duration: 0.3 }, 0.3)
                    .fromTo(
                        ".sg-head > *",
                        { z: -1600, y: 90, rotationX: 55, opacity: 0 },
                        { z: 0, y: 0, rotationX: 0, opacity: 1, duration: 0.7, stagger: 0.12, ease: "power3.out" },
                        0.1,
                    )
                    .fromTo(
                        ".sg-card",
                        { z: -2600, x: 320, rotationY: -95, rotationZ: 12, opacity: 0 },
                        { z: 0, x: 0, rotationY: 0, rotationZ: 0, opacity: 1, duration: 0.8, stagger: 0.35, ease: "power3.out" },
                        0.5,
                    );

                // the clock starts to run back: from the present to the month it was joined
                tl.to(cam, { past: 1, duration: 0.4, ease: "power2.inOut" }, 1.5);

                // 2. LEAP: down, up and over, then face down into the screen
                tl.to(".sg-head > *", { z: 600, y: -260, rotationX: -50, opacity: 0, duration: 0.6, stagger: 0.04, ease: "power2.in" }, 2.4)
                    .to(
                        ".sg-card",
                        {
                            z: 620,
                            x: (i) => [-0.55, 0.15, 0.5, -0.2, 0.3][i % 5] * W(),
                            y: (i) => [-0.45, 0.5, -0.15, 0.4, -0.3][i % 5] * H(),
                            rotationX: (i) => [70, -90, 45, -60, 80][i % 5],
                            rotationY: (i) => [-140, 100, 170, -90, 120][i % 5],
                            opacity: 0,
                            duration: 0.7,
                            stagger: 0.05,
                            ease: "power2.in",
                        },
                        2.45,
                    )
                    .to(nj, { crouch: 1, duration: 0.22, ease: "power2.inOut" }, 2.3)
                    .to(nj, { leap: 1, ground: 0, duration: 0.16, ease: "power2.out" }, 2.54)
                    .to(nj, { x: 0, duration: 0.75, ease: "sine.inOut" }, 2.54)
                    .to(nj, { y: () => -H() * 0.2, duration: 0.42, ease: "power2.out" }, 2.54)
                    .to(nj, { size: () => size() * 1.9, duration: 0.42, ease: "sine.out" }, 2.54)
                    .to(nj, { yaw: 180, duration: 0.5, ease: "sine.inOut" }, 2.62)
                    .to(".jt-cliff", { yPercent: 130, duration: 0.5, ease: "power2.in" }, 2.6)
                    .to(cam, { gate: 1, duration: 0.08 }, 2.42)
                    .fromTo(".jt-first", { "--drop": "-95vh" }, { "--drop": "0vh", duration: 0.5, ease: "bounce.out" }, 2.42)
                    .to(cam, { reveal: 1, duration: 0.5 }, 2.7)
                    .to(nj, { fly: 1, pitch: 64, wind: 1, duration: 0.45, ease: "sine.inOut" }, 2.92)
                    .to(nj, { y: () => H() * 0.13, duration: 0.6, ease: "sine.inOut" }, 2.96)
                    .to(nj, { size: () => size() * 1.4, duration: 0.6, ease: "sine.inOut" }, 2.96)
                    .set(".sg", { visibility: "hidden" }, 3.35)
                    .to(".jt-rewind", { opacity: 1, duration: 0.2 }, 3);

                tl.to(".jt-graph", { opacity: 1, duration: 0.3 }, 3);

                let t = F;
                landings.forEach((gate, i) => {
                    const legMonths = STOPS[i + 1] - STOPS[i];
                    const flight = 0.75 + legMonths * 0.135;
                    const A = t + flight; // the camera stops
                    const turns = 360 * (i + 1);
                    const inside = gsap.utils.selector(gate);

                    // 3. FLIGHT, with a barrel roll half way when there is room for one
                    tl.to(cam, { z: STOPS[i + 1] * MONTH_DEPTH, duration: flight, ease: "power1.inOut" }, t)
                        .to(cam, { wind: 1, duration: 0.4 }, t + 0.2)
                        .to(cam, { wind: 0, duration: 0.5 }, A - 0.55);
                    if (flight > 2) tl.to(nj, { spin: "+=360", duration: 0.7, ease: "power1.inOut" }, t + flight * 0.45);

                    // 4. ARRIVAL: up, over, and down onto the gate
                    tl.fromTo(inside(".cc-in"), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: "power2.out" }, A - 1)
                        .to(nj, { y: () => roof(gate) - size() * 1.05, duration: 0.4, ease: "sine.out" }, A - 0.6)
                        .to(nj, { size: onGate, duration: 0.6, ease: "sine.inOut" }, A - 0.6)
                        .to(nj, { pitch: turns, yaw: 58 + turns, duration: 0.6, ease: "sine.inOut" }, A - 0.5)
                        .to(nj, { fly: 0, leap: 0, wind: 0, duration: 0.4, ease: "sine.inOut" }, A - 0.45)
                        .to(nj, { ground: 1, duration: 0.28, ease: "sine.in" }, A - 0.18)
                        .to(nj, { y: () => roof(gate), duration: 0.3, ease: "power2.in" }, A - 0.2)
                        .to(gate, { "--dip": "7px", duration: 0.08, ease: "power2.out", yoyo: true, repeat: 1 }, A + 0.1)
                        .to(nj, { crouch: 0, duration: 0.25, ease: "power2.out" }, A + 0.18);

                    if (i === landings.length - 1) {
                        tl.to(".jt-rewind", { opacity: 0, duration: 0.2 }, A - 0.3)
                            .to(".jt-began", { opacity: 1, duration: 0.3 }, A + 0.3)
                            .to({}, { duration: 0.5 }, A + 0.6);
                        return;
                    }
                    // time to read, then off again: the sign swings up out of the way
                    const T = A + 0.9;
                    tl.to(nj, { crouch: 1, duration: 0.2, ease: "power2.inOut" }, T)
                        .to(inside(".jt-sign"), { rotationX: 85, autoAlpha: 0, transformOrigin: "50% 0%", duration: 0.35, ease: "power2.in" }, T + 0.1)
                        .to(nj, { leap: 1, ground: 0, duration: 0.14, ease: "power2.out" }, T + 0.2)
                        .to(nj, { y: () => roof(gate) - size() * 0.9, duration: 0.25, ease: "power2.out" }, T + 0.2)
                        .to(nj, { yaw: 180 + turns, duration: 0.35, ease: "sine.inOut" }, T + 0.22)
                        .to(nj, { fly: 1, wind: 1, pitch: 64 + turns, duration: 0.35, ease: "sine.inOut" }, T + 0.4)
                        .to(nj, { y: () => H() * 0.13, size: () => size() * 1.4, duration: 0.5, ease: "sine.inOut" }, T + 0.46);
                    t = T + 0.35;
                });

                const st = ScrollTrigger.create({
                    trigger: el,
                    start: "top top",
                    end: () => `+=${tl.duration() * H() * 0.58}`,
                    pin: true,
                    scrub: true,
                    animation: tl,
                    // Re-measured on refresh (the screen size is in the values). Rewound first, so the tweens record their
                    // starting values from the opening state rather than from wherever the scroll happens to be.
                    invalidateOnRefresh: true,
                    onRefreshInit: () => {
                        tl.progress(0);
                    },
                    onRefresh: measure,
                });

                // Drawn every frame while on screen, so the headband keeps blowing when the scroll rests.
                let onScreen = false;
                const watch = new IntersectionObserver(([entry]) => {
                    onScreen = entry.isIntersecting;
                });
                watch.observe(el);
                const tick = (time: number) => {
                    if (onScreen) draw(time);
                };
                gsap.ticker.add(tick);
                draw(0);

                return () => {
                    gsap.ticker.remove(tick);
                    watch.disconnect();
                    st.kill();
                    tl.kill();
                    for (const f of fly) {
                        f.style.removeProperty("opacity");
                        f.style.removeProperty("visibility");
                    }
                    world.style.removeProperty("transform");
                    reel.style.removeProperty("transform");
                    for (const m of moments) m.removeAttribute("style");
                    glow.style.removeProperty("opacity");
                    head.style.removeProperty("left");
                };
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    const label = (n: number) => ({ mon: MONTHS[n % 12], kanji: MONTH_KANJI[n % 12], year: Math.floor(n / 12) });

    return (
        <div ref={root} className="journey story-only story-motion-only relative hidden h-screen overflow-hidden md:block" style={{ perspective: PERSPECTIVE }}>
            {/* first light at the far end of the path, growing as it gets nearer. (It and the sky fade out at the bottom, so
                there is no edge between them and the next chapter's.) */}
            <div
                className="jt-glow pointer-events-none absolute inset-0 [mask-image:linear-gradient(#000_72%,transparent)] bg-[radial-gradient(ellipse_60%_65%_at_50%_52%,rgba(255,190,110,0.62),rgba(232,104,52,0.34)_38%,rgba(110,36,48,0.2)_68%,transparent)] opacity-0"
                aria-hidden
            />
            <canvas className="jt-sky pointer-events-none absolute inset-0 h-full w-full" aria-hidden />

            {/* 3 + 4. the gates flown back through; the camera moves them toward the screen */}
            <div className="jt-world absolute inset-0 [transform-style:preserve-3d]">
                {gates.map((g) => {
                    const { mon, kanji, year } = label(g.n);
                    return (
                        <div
                            key={g.n}
                            data-z={g.z}
                            className={`jt-fly ${g.first ? "jt-first" : ""} invisible pointer-events-none absolute left-1/2 top-1/2 w-[50vw]`}
                            style={{ transform: `translate3d(calc(-50% + ${g.x}vw), calc(-50% + ${g.y}vh + var(--drop, 0vh)), ${g.z}px)` }}
                            aria-hidden
                        >
                            <ToriiGate className="w-full [mask-image:linear-gradient(#000_70%,transparent)]" />
                            {/* the month, on the plaque hung from the beams */}
                            <div className="absolute left-1/2 top-[13%] flex h-[24%] w-[17%] -translate-x-1/2 flex-col items-center justify-center border-[0.18vw] border-[#c9973f] bg-[#100c12]">
                                <p className="whitespace-nowrap font-jp text-[2.3vw] font-black leading-none text-[#ffd9a8]">{kanji}</p>
                                <p className="mt-[0.7vw] whitespace-nowrap font-mono text-[0.95vw] uppercase leading-none tracking-[0.15em] text-white/75">
                                    {mon.slice(0, 3)} {year}
                                </p>
                            </div>
                        </div>
                    );
                })}
                {clubs.slice(1).map((club, i) => (
                    <div
                        key={club.name}
                        data-z={-STOPS[i + 1] * MONTH_DEPTH}
                        className="jt-fly jt-stop invisible absolute left-1/2 w-[min(94vw,150vh)]"
                        style={{ top: GATE_TOP, transform: `translate3d(-50%, calc(-50% + var(--dip, 0px)), ${-STOPS[i + 1] * MONTH_DEPTH}px)` }}
                    >
                        <ToriiGate span={WIDE_SPAN} className="w-full [mask-image:linear-gradient(#000_80%,transparent)]" />
                        <article
                            className="jt-sign absolute left-[16%] top-[30%] grid w-[68%] grid-cols-[0.9fr_1.1fr] items-center gap-8 rounded-sm bg-[#0d0b10] px-8 py-7 [@media(max-height:820px)]:py-4 shadow-[0_30px_80px_rgba(0,0,0,0.55)]"
                            style={{ borderTop: `4px solid ${club.accent}` }}
                        >
                            <div>
                                <div className="cc-in flex items-center gap-4">
                                    <Crest club={club} size={60} />
                                    <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em]" style={{ color: club.accent }}>
                                        <FiCalendar className="shrink-0" /> {club.period}
                                    </p>
                                </div>
                                <p className="cc-in mt-4 font-mono text-xs text-white/50 [@media(max-height:820px)]:hidden">$ {club.git}</p>
                                <h3 className="cc-in mt-2 whitespace-nowrap text-[clamp(1.75rem,min(3vw,5vh),3rem)] font-black leading-none tracking-tight">{club.name}</h3>
                                <p className="cc-in mt-3 font-semibold leading-snug text-white/80">{club.role}</p>
                                <div className="cc-in">
                                    <LinkRow club={club} className="mt-5" />
                                </div>
                            </div>
                            <ul className="space-y-3 text-white/80">
                                {club.highlights.map((h) => (
                                    <li key={h} className="cc-in flex gap-3 leading-snug">
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45" style={{ background: club.accent }} />
                                        {h}
                                    </li>
                                ))}
                            </ul>
                        </article>
                    </div>
                ))}
            </div>

            {/* 1. NOW: the newest club, its work, and the cliff the ninja leaps from */}
            <div className="sg absolute inset-0 [transform-style:preserve-3d]">
                <div className="sg-head absolute left-[7vw] top-[17vh] max-w-[46vw] [transform-style:preserve-3d]">
                    <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.3em]" style={{ color: now.accent }}>
                        <FiCalendar /> {now.period}
                    </p>
                    <div className="mt-4 flex items-center gap-5">
                        <Crest club={now} size={72} />
                        <h3 className="text-[clamp(2.5rem,5.8vw,6.5rem)] font-black leading-[0.9] tracking-tight">{now.name}</h3>
                    </div>
                    <p className="mt-4 text-xl font-semibold text-white/80">{now.role}</p>
                    <p className="mt-3 font-mono text-sm text-white/50">$ {now.git}</p>
                    <LinkRow club={now} className="mt-6" />
                </div>
                {now.highlights.map((h, i) => (
                    <div
                        key={i}
                        className="sg-card paper absolute right-[6vw] flex w-[min(30rem,38vw)] items-center gap-5 px-7 py-6 text-lg text-ink shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
                        style={{ top: `calc(max(28vh, 14rem) + ${i * 20}vh)`, borderLeft: `6px solid ${now.accent}` }}
                    >
                        <span className="font-jp text-3xl font-black text-ink/80">{COUNT_KANJI[i]}</span>
                        <p className="font-semibold leading-snug">{h}</p>
                    </div>
                ))}
                <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="jt-cliff absolute bottom-0 left-0 h-[20vh] w-[42vw]" aria-hidden>
                    <path d="M0 200 L0 4 Q140 0 300 4 L400 8 L450 36 L500 110 L540 200 Z" fill="#07070c" />
                    <path d="M0 4 Q140 0 300 4 L400 8 L450 36" stroke="rgba(255,236,200,0.35)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
                </svg>
            </div>

            <canvas className="jt-ninja pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden />

            {/* the date, on a reel that rolls back from the present a month at a time, and what happened then */}
            <div className="pointer-events-none absolute right-[6vw] top-[max(6vh,5.35rem)] z-40 text-right" aria-hidden>
                <div className="relative mb-1 h-4 font-mono text-xs uppercase tracking-[0.3em]">
                    <p className="jt-rewind absolute right-0 whitespace-nowrap text-[#ff8a3d] opacity-0">
                        <span className="motion-safe:animate-pulse">◀◀ Rewinding</span>
                    </p>
                    <p className="jt-began absolute right-0 whitespace-nowrap text-white/60 opacity-0">Where it all began</p>
                </div>
                <div className="h-16 overflow-hidden">
                    <div className="jt-reel will-change-transform">
                        <div className="flex h-16 items-center justify-end gap-3">
                            <span className="font-jp text-lg text-white/45">現在</span>
                            <span className="text-3xl font-black tracking-tight lg:text-5xl">Present</span>
                        </div>
                        {Array.from({ length: MONTHS_BACK + 1 }, (_, k) => {
                            const { mon, kanji, year } = label(clubStart(now) - k);
                            return (
                                <div key={k} className="flex h-16 items-center justify-end gap-3">
                                    <span className="font-jp text-lg text-white/45">{kanji}</span>
                                    <span className="whitespace-nowrap text-3xl font-black tracking-tight lg:text-5xl">
                                        {mon} <span className="text-white/40">{year}</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <div className="relative h-8">
                    {MOMENTS.map(({ row, text, club }) => (
                        <p key={row} className="jt-moment absolute right-0 top-0 whitespace-nowrap text-xl font-semibold leading-8 text-white/75 opacity-0 lg:text-2xl">
                            {text} <span className="font-black" style={{ color: club.accent }}>{club.name}</span>
                        </p>
                    ))}
                </div>
            </div>
            {/* where this is in the whole history */}
            <div className="jt-graph pointer-events-none absolute bottom-[1.5vh] left-1/2 z-10 w-[min(64vw,60rem)] origin-bottom -translate-x-1/2 rounded-md bg-[#0b0a12]/85 [@media(max-height:820px)]:scale-75 [@media(max-height:720px)]:hidden px-6 py-1 opacity-0 [&_.gg-head]:block" aria-hidden>
                <GitGraph />
            </div>
            <p className="jt-hint pointer-events-none absolute bottom-[6vh] left-1/2 z-40 -translate-x-1/2 font-mono text-xs uppercase tracking-[0.3em] text-white/50" aria-hidden>
                Scroll to rewind ◀◀
            </p>
        </div>
    );
}

export function Clubs() {
    const story = useStoryMode();
    return (
        <section id="clubs" className="relative z-10">
            {/* the plain layout (also story mode when motion is reduced): the banners side by side, newest first */}
            <div className="story-motion-hide px-6 py-32 sm:py-40">
                <div className="mx-auto max-w-6xl">
                    <SectionHeader title="Clans & contracts." accent="#f87171" className="mb-20" />
                    <GitGraph className="mb-20" />
                    <div className="grid gap-16 md:grid-cols-2 md:gap-12 lg:grid-cols-3">
                        {clubs.map((club, i) => (
                            <ClanBanner key={club.name} club={club} index={i} />
                        ))}
                    </div>
                </div>
            </div>
            <div className="story-only story-motion-only px-6 pb-16 pt-32 sm:pt-40">
                <div className="mx-auto max-w-7xl">
                    <SectionHeader title="Clans & contracts." accent="#f87171" />
                </div>
            </div>
            {/* (built afresh each time the story is switched on: on elements it has moved before, GSAP misreads where they
                start, which loses the cliff and turns the cards upside down) */}
            <JourneyFlight key={story ? "playing" : "skipped"} />
        </section>
    );
}
