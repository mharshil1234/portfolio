"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA } from "@/lib/camera";
import { useStoryMode } from "@/lib/story";
import { KunaiShape } from "@/components/story/scenes";
import { drawNinja, ninjaAtRest, PALE, type NinjaLook, type NinjaState } from "@/components/story/ninja3d";
import { beginFrame } from "@/components/story/stage";
import { heroView } from "./HeroNinja";
import { finalFrame, stance } from "./ninjaScene";
import { LEAVES_AT, PERCH, stops, THROWER } from "./stops";

const { clamp, interpolate } = gsap.utils;

/** A value over the scroll: [at, value, ease into it] stops, held before the first and after the last. */
type Stop = [number, number, string?];
const along = (at: number, stops: Stop[]) => {
    const i = stops.findIndex(([t]) => at < t);
    if (i === 0) return stops[0][1];
    if (i < 0) return stops[stops.length - 1][1];
    const [[t0, a], [t1, b, ease = "none"]] = [stops[i - 1], stops[i]];
    return a + (b - a) * gsap.parseEase(ease)((at - t0) / (t1 - t0));
};

/** The ninja's colours, going dark against the low sun (0 to 1) until they match the cliff's silhouette. */
const DARK = "#07070c";
const darken = (k: number, keepRed = false): NinjaLook => {
    const mix = (c: string) => interpolate(c, DARK, k);
    const pair = ([a, b]: readonly [string, string]) => [mix(a), mix(b)] as const;
    return { cloth: pair(PALE.cloth), wrap: pair(PALE.wrap), dark: pair(PALE.dark), red: keepRed ? PALE.red : pair(PALE.red), gold: pair(PALE.gold), line: mix(PALE.line), skin: mix(PALE.skin) };
};
const dusk = (k: number) => darken(k);
/** The same against the moon at the end, but for the headband. */
const moonlit = (k: number) => (k ? darken(k, true) : PALE);

type Spot = { x: number; y: number; size: number };

/**
 * A leap and a flight away from us through the next chapter's gate, by `u`: takes off at 0.16, somersaults at 0.42,
 * swoops in close at 0.8 and is a speck in the gateway at 1.5. `side` -1 mirrors the path.
 */
const flight = (u: number, from: { x: number; y: number; size: number; yaw: number; tilt: number }, W: number, H: number, side: 1 | -1): NinjaState => ({
    ...ninjaAtRest(),
    x: along(u, [[0.16, from.x], [0.42, side * W * 0.2, "sine.out"], [0.8, -side * W * 0.16, "sine.inOut"], [1.12, side * W * 0.12, "sine.inOut"], [1.5, 0, "sine.inOut"]]),
    y: along(u, [[0.16, from.y], [0.42, -H * 0.16, "power2.out"], [0.8, H * 0.24, "sine.inOut"], [1.5, H * 0.2, "sine.out"]]),
    size: along(u, [[0.16, from.size], [0.42, H * 0.3, "sine.out"], [0.72, H * 0.5, "sine.inOut"], [1.5, H * 0.03, "power2.out"]]),
    yaw: along(u, [[0.14, from.yaw], [0.7, from.yaw > 0 ? 180 : -180, "sine.inOut"]]),
    tilt: along(u, [[0.16, from.tilt], [0.5, 0]]),
    ground: along(u, [[0.16, 1], [0.28, 0, "sine.out"]]),
    leap: along(u, [[0.15, 0], [0.26, 1, "power2.out"], [0.55, 1], [0.76, 0]]),
    fly: along(u, [[0.52, 0], [0.78, 1, "sine.inOut"]]),
    pitch: along(u, [[0.52, 0], [0.78, 64, "sine.inOut"]]),
    flip: along(u, [[0.24, 0], [0.62, 360, "sine.inOut"]]),
    bank: along(u, [[0.6, 0], [0.82, -side * 26, "sine.inOut"], [1.12, side * 24, "sine.inOut"], [1.45, 0, "sine.inOut"]]),
    spin: along(u, [[1.1, 0], [1.46, side * 360, "power1.inOut"]]),
    wind: along(u, [[0.14, 0], [0.4, 0.5], [0.78, 1]]),
});
const fade = (u: number) => along(u, [[1.48, 1], [1.56, 0]]);

/**
 * Story mode: the hero's ninja carries the reader through the first two chapters. As the page scrolls it pulls its
 * sword out of the ground, leaps, somersaults toward us and flies ahead through Chapter I's gate; on the other side
 * it drops toward the cliff in About, darkening against the low sun, and settles there as the silhouette the closing
 * shot pushes in on. It opens its eyes, springs off the cliff and through Chapter II's gate, and comes down beside
 * the board in Skills as the left of the two ninjas training there (or, with no room for them, on top of the board).
 * Then on again each time: to the ledge where the Journey starts, off its last gate to the Missions, and from there to
 * the top of the tower in Contact, where it stands before the moon. (Those three draw it while it is at work: `stops`.)
 *
 * Everything is worked out from the scroll position each frame, so it plays the same in both directions.
 */
export function NinjaLeap() {
    const ref = useRef<HTMLCanvasElement>(null);
    const grip = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add(CAMERA_MEDIA, () => {
                const canvas = ref.current!;
                const hero = document.getElementById("hero");
                const about = document.getElementById("about");
                const skills = document.getElementById("skills");
                const seat = about?.querySelector(".origin-seat");
                const sitter = about?.querySelector<SVGGElement>(".origin-ninja");
                // About's closing shot pins the section inside this wrapper, which keeps scrolling
                const wrap = about?.closest(".about-wrap");
                const thrower = skills?.querySelector<HTMLElement>(".ninja-left");
                const board = skills?.querySelector(".board");
                const hold = skills?.querySelector(".board-hold");
                const journey = document.querySelector(".journey");
                const missionsSection = document.getElementById("projects");
                const cards = ["clubs", "projects", "contact"].map((id) => document.querySelector(`[data-chapter="${id}"]`)!);
                const tower = document.querySelector<SVGSVGElement>(".epi-tower");
                const ridge = tower?.querySelector(".epi-seat");
                const watcher = tower?.querySelector<SVGGElement>(".epi-ninja");
                const towerArm = tower?.querySelector<SVGGElement>(".epi-arm");
                const towerEyes = tower?.querySelector<SVGGElement>(".epi-eyes");
                if (!hero || !about || !seat || !sitter || !wrap || !thrower || !board || !hold) return;
                if (!journey || !missionsSection || !cards.every(Boolean) || !tower || !ridge || !watcher || !towerArm || !towerEyes) return;
                // this ninja plays the whole story, so the flat ones on the cliff and the tower stay out of it
                sitter.style.display = "none";
                watcher.style.visibility = "hidden";
                stops.tower.playing = true;
                let blank = true;

                /** Out of the ground at the hero, and off. */
                const leaveHero = (s: number, W: number, H: number): NinjaState => {
                    const from = finalFrame(true);
                    const spot = stance(from, hero.clientWidth, hero.clientHeight);
                    // (on the ground it moves with the page)
                    const y = spot.y + hero.clientHeight / 2 - H / 2 - Math.min(s, 0.16) * H;
                    return {
                        ...flight(s, { ...spot, y, yaw: from.ninja.yaw, tilt: from.cam.el }, W, H, 1),
                        kneel: along(s, [[0.13, 1], [0.24, 0, "power2.out"]]),
                        // out of the ground, then up over the head; sheathed on its back mid-somersault
                        sword:
                            s < 0.44
                                ? {
                                      ...from.ninja.sword,
                                      gripY: along(s, [[0, 0.44], [0.13, 0.62, "power2.in"], [0.26, 0.95, "power2.out"]]),
                                      gripZ: along(s, [[0.13, from.ninja.sword.gripZ], [0.26, 0.2, "power2.out"]]),
                                      angle: along(s, [[0.13, -90], [0.32, 120, "power2.inOut"]]),
                                      heat: along(s, [[0.1, 1], [0.44, 0]]),
                                  }
                                : undefined,
                    };
                };

                /**
                 * Down onto the cliff: one long glide, measured from the seat so it touches down softly however the
                 * cliff moves, folding into the sitting pose and going dark on the way.
                 */
                const sitDown = (e: number, at: { x: number; y: number; size: number }, W: number, H: number): NinjaState => {
                    const left = 1 - gsap.parseEase("sine.out")(clamp(0, 1, (e + 0.84) / 0.78));
                    return {
                        ...ninjaAtRest(),
                        x: at.x - (at.x + W * 0.06) * left,
                        y: at.y - H * 2.05 * left,
                        size: at.size + (H * 0.42 - at.size) * left,
                        yaw: along(e, [[-0.7, 70], [-0.1, -14, "sine.inOut"]]),
                        ground: along(e, [[-0.55, 0], [-0.12, 1, "sine.inOut"]]),
                        flip: along(e, [[-0.84, 0], [-0.34, 360, "sine.inOut"]]),
                        leap: along(e, [[-0.5, 1], [-0.16, 0, "sine.inOut"]]),
                        sit: along(e, [[-0.42, 0], [-0.07, 1, "sine.inOut"], [1.13, 1], [1.26, 0, "sine.inOut"]]),
                        crouch: along(e, [[1.13, 0], [1.26, 1, "sine.inOut"]]), // gathering itself for the next leap
                        eyes: along(e, [[0.92, 0], [1.02, 1]]), // as the closing shot (1.2 screens long) ends
                        wind: along(e, [[-0.5, 0.6], [-0.05, 0, "sine.inOut"]]),
                    };
                };

                /** Off the cliff, on the beats of Chapter II's gate, back in the light. */
                const cliffLeap = (e: number) => along(e, [[1.26, 0.16], [1.5, 0.42], [1.82, 0.8], [2.05, 1.12], [2.29, 1.5], [2.33, 1.56]]);
                const leaveCliff = (e: number, at: { x: number; y: number; size: number }, W: number, H: number): NinjaState => {
                    const u = cliffLeap(e);
                    // (the seat keeps rising with the page; the leap starts from where it was)
                    return {
                        ...flight(u, { ...at, y: at.y + (e - 1.26) * H, yaw: -14, tilt: 0 }, W, H, -1),
                        crouch: along(u, [[0.16, 1], [0.28, 0, "power2.out"]]),
                        eyes: along(u, [[0.16, 1], [0.4, 0]]),
                    };
                };

                /**
                 * Down into a section; `p` runs from 0 (above the screen) to 1 (landed). `drop`: how far above the spot
                 * it starts, and `dx` how far beside it, in screens. `crouch`: how low it stays once landed.
                 */
                const comeDown = (p: number, at: Spot, to: { drop: number; dx: number; yaw: number; crouch?: number; arm?: number }, W: number, H: number): NinjaState => {
                    const left = 1 - gsap.parseEase("sine.out")(p);
                    return {
                        ...ninjaAtRest(),
                        x: at.x + W * to.dx * left,
                        y: at.y - H * to.drop * left,
                        size: at.size + (H * 0.42 - at.size) * left,
                        yaw: along(p, [[0.1, to.yaw + Math.sign(to.yaw) * 60], [0.8, to.yaw, "sine.inOut"]]),
                        ground: along(p, [[0.4, 0], [0.92, 1, "sine.inOut"]]),
                        flip: along(p, [[0, 0], [0.66, 360, "sine.inOut"]]),
                        leap: along(p, [[0.5, 1], [0.86, 0, "sine.inOut"]]),
                        crouch: along(p, [[0.55, 0], [0.86, 0.75, "sine.inOut"], [1, to.crouch ?? 0, "sine.inOut"]]),
                        wind: along(p, [[0.4, 0.6], [0.95, 0, "sine.inOut"]]),
                        // the throwing arm comes down into whatever it is doing there
                        arm: to.arm,
                        armMix: along(p, [[0.55, 0], [1, 1, "sine.inOut"]]),
                    };
                };

                /**
                 * Off again: `c` is how far (in screens) the next chapter card is past the top of the screen, `c0` where
                 * it takes off, and `lines` how many lines that card says before its gate arrives (the ninja goes through
                 * with it). `hop`: straight up out of the frame for a while, clear of what is there to read, in front of the section
                 * or behind it.
                 */
                const GATHER = 0.12;
                const beat = (c: number, c0: number, lines: number) => {
                    const end = lines > 1 ? 0.52 : 0.09;
                    return along(c, [[c0 - GATHER, 0.04], [c0, 0.16], [c0 + 0.26, 0.42], [end - (lines > 1 ? 0.7 : 0.47), 0.8], [end - (lines > 1 ? 0.4 : 0.24), 1.12], [end, 1.5], [end + 0.04, 1.56]]);
                };
                const goOn = (u: number, since: number, at: Spot, from: { yaw: number; crouch?: number; arm?: number; hop?: "over" | "behind" }, W: number, H: number, side: 1 | -1): NinjaState => {
                    // (what it stood on scrolls away; the leap starts from where it was)
                    const n = flight(u, { ...at, y: at.y + Math.max(0, since) * H, yaw: from.yaw, tilt: 0 }, W, H, side);
                    if (from.hop) {
                        // straight up, and across only once out of sight
                        n.y -= H * 1.15 * Math.sin(Math.PI * clamp(0, 1, (u - 0.2) / 0.58));
                        n.x = interpolate(at.x, n.x, clamp(0, 1, (u - 0.4) / 0.12));
                    }
                    return {
                        ...n,
                        crouch: along(u, [[0.04, from.crouch ?? 0], [0.15, 1, "sine.inOut"], [0.28, 0, "power2.out"]]),
                        arm: from.arm,
                        armMix: along(u, [[0.08, 1], [0.24, 0]]),
                    };
                };

                const tick = (time: number) => {
                    const [W, H] = [window.innerWidth, window.innerHeight];
                    const s = window.scrollY / H; // screens scrolled
                    const e = -(wrap.getBoundingClientRect().top + about.offsetHeight - H) / H; // the same, from where About's closing shot begins
                    heroView.away = s > 0.001;

                    let front = e > 1.26 && e < 2.4; // leaping off something toward us, it is in front of it
                    let n: NinjaState | undefined;
                    let look = PALE;
                    let alpha = 1;
                    let [training, path, missions, onTower] = [false, false, false, false];

                    if (e < 2.4) {
                        // the seat, followed live: it rises with the page, and the closing shot zooms it
                        const r = seat.getBoundingClientRect();
                        const at = { x: r.left + r.width / 2 - W / 2, y: r.top - H / 2, size: r.width * 0.98 };
                        if (e > 1.26) {
                            n = leaveCliff(e, at, W, H);
                            alpha = fade(cliffLeap(e));
                            look = dusk(along(e, [[1.26, 0.96], [1.56, 0, "sine.inOut"]]));
                        } else if (e > -0.84) {
                            n = sitDown(e, at, W, H);
                            look = dusk(along(e, [[-0.62, 0], [-0.16, 0.96, "sine.inOut"]]));
                        } else if (s > 0.001) {
                            n = leaveHero(s, W, H);
                            alpha = fade(s);
                        }
                    } else {
                        const [toJourney, toMissions, toTower] = cards.map((el) => -el.getBoundingClientRect().top / H);
                        /** Lands as the ground at `g` (screens from the top) rises from `g0` to `g1`. */
                        const land = (g: number, g0: number, g1: number) => clamp(0, 1, (g0 - g) / (g0 - g1));
                        const leave = (c: number, c0: number, lines: number, at: Spot, from: Parameters<typeof goOn>[3], side: 1 | -1) => {
                            const u = beat(c, c0, lines);
                            n = goOn(u, c - c0, at, from, W, H, side);
                            alpha = fade(u);
                            // (it only ever changes layer up there, out of sight)
                            front = from.hop !== "behind" || u > 0.5;
                        };

                        if (toJourney < 1) {
                            const perch = !thrower.offsetParent; // no room for the training ninjas beside the board
                            const r = (perch ? board : thrower).getBoundingClientRect();
                            const at = perch
                                ? { x: r.right - PERCH.inset - W / 2, y: r.top + 3 - H / 2, size: PERCH.size }
                                : { x: r.left + r.width / 2 - W / 2, y: r.bottom - THROWER.ground - H / 2, size: THROWER.size };
                            const g = at.y / H + 0.5;
                            // the board waits on screen while they throw: leave once that is over and it is moving again
                            const c0 = toJourney + hold.getBoundingClientRect().bottom / H - (perch ? LEAVES_AT.perched : LEAVES_AT.beside);
                            const { arm } = stops.training;
                            const pose = perch ? { yaw: PERCH.yaw, crouch: PERCH.crouch, arm } : { yaw: THROWER.yaw, arm };
                            if (toJourney > c0 - GATHER) leave(toJourney, c0, 2, at, { ...pose, hop: "behind" }, 1);
                            else {
                                const g0 = perch ? 1.1 : 1.65;
                                const p = land(g, g0, perch ? 0.5 : 0.97);
                                // (once beside the board, Skills draws it)
                                training = p === 1 && !perch;
                                // clear of the board all the way down
                                if (p > 0 && !training) n = comeDown(p, at, { ...pose, drop: g0 + 0.4, dx: perch ? 0.04 : -0.045 }, W, H);
                            }
                        } else if (toMissions < 0.6) {
                            const r = journey.getBoundingClientRect();
                            const { x, y, size, yaw } = stops.path;
                            const at = { x: r.left + r.width / 2 + x - W / 2, y: r.top + r.height / 2 + y - H / 2, size };
                            if (toMissions > -0.97 - GATHER) {
                                // (still held in place until -1)
                                if (toMissions > -0.99) leave(toMissions, -0.87, 1, at, { yaw, hop: "over" }, -1);
                                else path = true;
                            } else {
                                const p = land(at.y / H + 0.5, 1.68, 0.98);
                                path = p === 1;
                                if (p > 0 && !path) n = comeDown(p, at, { yaw, drop: 2.1, dx: 0.05 }, W, H);
                            }
                        } else if (toTower < 1) {
                            const r = missionsSection.getBoundingClientRect();
                            const { x, y, size, yaw } = stops.missions;
                            const at = { x: r.left + r.width / 2 + x - W / 2, y: r.top + r.height / 2 + y - H / 2, size };
                            const g = at.y / H + 0.5;
                            const gone = toTower > -1.75; // the missions have let go of the screen
                            const c0 = toTower + g - 0.62;
                            if (gone && toTower > c0 - GATHER) leave(toTower, c0, 2, at, { yaw, hop: "over" }, 1);
                            else {
                                const p = land(g, 1.55, 0.96);
                                missions = p === 1;
                                // on the near side of the village, where the Missions draw it: in front all the way down
                                front = true;
                                if (p > 0 && !missions) n = comeDown(p, at, { yaw, drop: 1.98, dx: -0.04 }, W, H);
                            }
                        } else {
                            // the tower's ridge, followed live: the finale zooms it, bringing the ninja before the moon
                            const r = ridge.getBoundingClientRect();
                            const at = { x: r.left + r.width / 2 - W / 2, y: r.top + 1 - H / 2, size: r.width * 0.59 };
                            const zoom = r.width / ((tower.clientHeight / 640) * 100);
                            // (long landed by the time the finale starts to move the ridge about)
                            const p = zoom > 1.005 ? 1 : land(r.top / H, 1.46, 0.74); // down before the letter can be sent
                            // the arm follows the drawn ninja's, which the sent letter's kunai has catch and throw
                            const swing = Number(gsap.getProperty(towerArm, "rotation")) || 0;
                            if (p > 0 && r.top > 0) {
                                const eyes = Number(towerEyes.style.opacity) || 0;
                                n = { ...comeDown(p, at, { yaw: 42, arm: 14 - swing, drop: 1.9, dx: -0.03 }, W, H), eyes };
                                if (p === 1) n.yaw = 42 - 26 * eyes; // looking back at us at the very end
                                look = moonlit(0.95 * clamp(0, 1, (zoom - 1.05) / 0.7));
                                onTower = p === 1;
                            }
                        }
                    }
                    stops.training.away = !training;
                    stops.path.away = !path;
                    stops.missions.away = !missions;
                    stops.tower.here = onTower;

                    canvas.style.zIndex = front ? "11" : "";
                    if (!n || alpha <= 0) {
                        if (!blank) beginFrame(canvas);
                        blank = true;
                        return;
                    }
                    blank = false;
                    const { ctx } = beginFrame(canvas);
                    ctx.globalAlpha = alpha;
                    const { hand, elbow } = drawNinja(ctx, n, time, look);
                    if (onTower) {
                        // where the kunai is caught, held (half its own size at the tower's) and let go
                        const turn = (Math.atan2(hand.y - elbow.y, hand.x - elbow.x) * 180) / Math.PI;
                        grip.current!.style.transform = `translate(${hand.x + W / 2 - 4}px, ${hand.y + H / 2 - 4}px) rotate(${turn}deg) scale(${(n.size / 59) * 0.5})`;
                    }
                };
                gsap.ticker.add(tick);
                return () => {
                    gsap.ticker.remove(tick);
                    beginFrame(canvas);
                    canvas.style.zIndex = "";
                    heroView.away = stops.training.away = stops.path.away = stops.missions.away = stops.tower.here = stops.tower.playing = false;
                    sitter.style.display = "";
                    watcher.style.visibility = "";
                };
            });
            return () => mm.revert();
        },
        { dependencies: [story], revertOnUpdate: true },
    );

    return (
        <>
            {/* Over the hero's ground but under its text, the chapters' gates and the sections */}
            <canvas ref={ref} className="story-only pointer-events-none fixed inset-0 h-full w-full" aria-hidden />
            {/* Its hand on Contact's tower, and the kunai it catches there (shown by Contact) */}
            <div ref={grip} className="ninja-hand story-only pointer-events-none fixed left-0 top-0 z-[11] h-2 w-2" aria-hidden>
                <svg viewBox="0 0 100 30" className="ninja-held invisible absolute -left-[27px] -top-[11px] h-[30px] w-[100px] max-w-none overflow-visible opacity-0">
                    <KunaiShape />
                </svg>
            </div>
        </>
    );
}
