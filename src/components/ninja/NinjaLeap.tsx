"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { CAMERA_MEDIA, placeOf } from "@/lib/camera";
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
/** How it stands at one of its places: the pose it leaps out of, or lands in. */
type Pose = { yaw: number; tilt?: number; crouch?: number; arm?: number; sit?: boolean };

/** Screens of scroll spent crouching before a leap. */
const GATHER = 0.12;

/** Standing (or sitting) where it is; `since` counts up to 0 as it gathers itself for the next leap. */
const stand = (at: Spot, pose: Pose, since = -1): NinjaState => ({
    ...ninjaAtRest(),
    ...at,
    yaw: pose.yaw,
    tilt: pose.tilt ?? 0,
    sit: pose.sit ? along(since, [[-GATHER, 1], [0, 0, "sine.inOut"]]) : 0,
    crouch: along(since, [[-GATHER, pose.crouch ?? 0], [0, 1, "sine.inOut"]]),
    arm: pose.arm,
    armMix: 1,
});

/**
 * One leap from a place in one section to a place in the next: up toward us, a somersault, and down. `u` runs from 0
 * (takes off) to 1 (lands).
 */
const leap = (u: number, from: Spot & Pose, to: Spot & Pose, H: number): NinjaState => {
    const facing = to.x < from.x ? -80 : 80;
    return {
        ...ninjaAtRest(),
        x: along(u, [[0, from.x], [1, to.x, "sine.inOut"]]),
        y: along(u, [[0, from.y], [0.42, Math.min(-H * 0.2, from.y - H * 0.08), "sine.out"], [1, to.y, to.sit ? "sine.inOut" : "sine.in"]]),
        size: along(u, [[0, from.size], [0.42, H * 0.28, "sine.inOut"], [1, to.size, "sine.inOut"]]),
        yaw: along(u, [[0, from.yaw], [0.3, facing, "sine.inOut"], [0.6, facing], [0.92, to.yaw, "sine.inOut"]]),
        tilt: along(u, [[0, from.tilt ?? 0], [0.4, 0]]),
        ground: along(u, [[0, 1], [0.12, 0, "sine.out"], [0.72, 0], [0.95, 1, "sine.inOut"]]),
        leap: along(u, [[0, 0], [0.12, 1, "power2.out"], [0.62, 1], [0.86, 0, "sine.inOut"]]),
        flip: along(u, [[0.1, 0], [0.68, 360, "sine.inOut"]]),
        crouch: along(u, [[0, 1], [0.12, 0, "power2.out"], [0.68, 0], [0.88, to.sit ? 0 : 0.75, "sine.inOut"], [1, to.crouch ?? 0, "sine.inOut"]]),
        sit: to.sit ? along(u, [[0.68, 0], [1, 1, "sine.inOut"]]) : 0,
        wind: along(u, [[0, 0], [0.3, 0.8], [0.65, 0.8], [0.95, 0, "sine.inOut"]]),
        // the arm lets go of what it was doing, then comes down into what it does next
        arm: u < 0.5 ? from.arm : to.arm,
        armMix: along(u, [[0, 1], [0.2, 0], [0.6, 0], [1, 1, "sine.inOut"]]),
    };
};

/**
 * Story mode: the hero's ninja carries the reader through the whole page, one leap from each section to the next. It
 * pulls its sword out of the ground and leaps from the hero to the cliff in About, darkening against the low sun until
 * it is the silhouette the closing shot pushes in on. It opens its eyes and springs off to the board in Skills, as the
 * left of the two ninjas training there (or, with no room for them, on top of the board); then to the ledge where the
 * Journey starts, off its last gate to the Missions, and from there to the top of the tower in Contact, where it stands
 * before the moon. (Those three draw it while it is at work: `stops`.)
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
                const clubs = document.getElementById("clubs");
                const tower = document.querySelector<SVGSVGElement>(".epi-tower");
                const ridge = tower?.querySelector(".epi-seat");
                const watcher = tower?.querySelector<SVGGElement>(".epi-ninja");
                const towerArm = tower?.querySelector<SVGGElement>(".epi-arm");
                const towerEyes = tower?.querySelector<SVGGElement>(".epi-eyes");
                if (!hero || !about || !seat || !sitter || !wrap || !thrower || !board || !hold) return;
                if (!journey || !missionsSection || !clubs || !tower || !ridge || !watcher || !towerArm || !towerEyes) return;
                // this ninja plays the whole story, so the flat ones on the cliff and the tower stay out of it
                sitter.style.display = "none";
                watcher.style.visibility = "hidden";
                stops.tower.playing = true;
                let blank = true;

                const tick = (time: number) => {
                    const [W, H] = [window.innerWidth, window.innerHeight];
                    const s = window.scrollY / H; // screens scrolled
                    const e = -(wrap.getBoundingClientRect().top + about.offsetHeight - H) / H; // the same, from where About's closing shot begins
                    heroView.away = s > 0.001;

                    let front = false; // over the sections, rather than under them
                    let n: NinjaState | undefined;
                    let look = PALE;
                    let [training, path, missions, onTower] = [false, false, false, false];

                    /**
                     * In the air. `since`: screens scrolled since it took off, and `left`: how many until it lands. Both
                     * places move with the page, so it leaves from where the one was and heads for where the other will be.
                     */
                    const fly = (since: number, left: number, from: Spot & Pose, to: Spot & Pose) => {
                        const u = clamp(0, 1, since / (since + left));
                        n = leap(u, { ...from, y: from.y + since * H }, { ...to, y: to.y - left * H }, H);
                        return u;
                    };
                    const middle = (r: DOMRect, at: Spot): Spot => ({ x: r.left + r.width / 2 + at.x - W / 2, y: r.top + r.height / 2 + at.y - H / 2, size: at.size });
                    /** How far down the screen its feet are, in screens. */
                    const down = (at: Spot) => at.y / H + 0.5;

                    // Where it stands in each section (followed live), how long until it lands there, and since it left

                    // the cliff rises with the page, and the closing shot zooms it
                    const seatBox = seat.getBoundingClientRect();
                    const cliff = { x: seatBox.left + seatBox.width / 2 - W / 2, y: seatBox.top - H / 2, size: seatBox.width * 0.98, yaw: -14, sit: true };
                    const toCliff = -0.07 - e;
                    const offCliff = e - 1.26;

                    // the board waits on screen while they throw: it leaves once that is over and the board is moving again
                    const perch = !thrower.offsetParent; // no room for the training ninjas beside the board
                    const spotBox = (perch ? board : thrower).getBoundingClientRect();
                    const { arm } = stops.training;
                    const beside = perch
                        ? { x: spotBox.right - PERCH.inset - W / 2, y: spotBox.top + 3 - H / 2, size: PERCH.size, yaw: PERCH.yaw, crouch: PERCH.crouch, arm }
                        : { x: spotBox.left + spotBox.width / 2 - W / 2, y: spotBox.bottom - THROWER.ground - H / 2, size: THROWER.size, yaw: THROWER.yaw, arm };
                    const toBoard = down(beside) - (perch ? 0.5 : 0.97);
                    const offBoard = (perch ? LEAVES_AT.perched : LEAVES_AT.beside) - hold.getBoundingClientRect().bottom / H;

                    const journeyBox = journey.getBoundingClientRect();
                    const ledge = { ...middle(journeyBox, stops.path), yaw: stops.path.yaw };
                    // (once the Journey is held on screen it is there, wherever that takes it)
                    const toLedge = journeyBox.top <= 0 ? 0 : down(ledge) - 0.98;
                    const offGate = 0.87 - clubs.getBoundingClientRect().bottom / H;

                    const missionsBox = missionsSection.getBoundingClientRect();
                    const street = { ...middle(missionsBox, stops.missions), yaw: stops.missions.yaw };
                    const toStreet = missionsBox.top <= 0 ? 0 : down(street) - 0.96;
                    // (not while the missions are held on screen)
                    const offStreet = placeOf(missionsSection).getBoundingClientRect().bottom < H - 1 ? 0.62 - down(street) : -1;

                    if (offCliff <= 0) {
                        if (toCliff <= 0) {
                            n = { ...stand(cliff, cliff, offCliff), eyes: along(e, [[0.92, 0], [1.02, 1]]) }; // as the closing shot (1.2 screens long) ends
                            look = dusk(0.96);
                        } else if (s > 0.001) {
                            const from = finalFrame(true);
                            const spot = stance(from, hero.clientWidth, hero.clientHeight);
                            const off = s - 0.16;
                            // (on the ground it moves with the page)
                            const ground = { ...spot, y: spot.y + hero.clientHeight / 2 - H / 2 - s * H, yaw: from.ninja.yaw, tilt: from.cam.el };
                            const u = off > 0 ? fly(off, toCliff, ground, cliff) : 0;
                            if (off <= 0) n = stand(ground, ground);
                            n = {
                                ...n!,
                                crouch: 0,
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
                            look = dusk(along(u, [[0.6, 0], [0.96, 0.96, "sine.inOut"]]));
                        }
                    } else if (offBoard <= 0) {
                        if (toBoard > 0) {
                            const u = fly(offCliff, toBoard, cliff, beside);
                            n = { ...n!, eyes: along(u, [[0, 1], [0.2, 0]]) };
                            look = dusk(along(u, [[0, 0.96], [0.3, 0, "sine.inOut"]]));
                            front = true; // the cliff is behind it now
                        } else if (perch || offBoard > -GATHER) n = stand(beside, beside, offBoard);
                        else training = true; // (beside the board, Skills draws it)
                    } else if (offGate <= 0) {
                        // behind the scrolls hanging under the board, clear of what is there to read
                        if (toLedge > 0) fly(offBoard, toLedge, beside, ledge);
                        else if (offGate > -GATHER) {
                            n = stand(ledge, ledge, offGate);
                            front = true;
                        } else path = true;
                    } else if (offStreet <= 0) {
                        // on the near side of the village, where the Missions draw it
                        front = true;
                        if (toStreet > 0) fly(offGate, toStreet, ledge, street);
                        else if (offStreet > -GATHER) n = stand(street, street, offStreet);
                        else missions = true;
                    } else {
                        // the tower's ridge, followed live: the finale zooms it, bringing the ninja before the moon
                        const r = ridge.getBoundingClientRect();
                        const zoom = r.width / ((tower.clientHeight / 640) * 100);
                        // the arm follows the drawn ninja's, which the sent letter's kunai has catch and throw
                        const swing = Number(gsap.getProperty(towerArm, "rotation")) || 0;
                        const eyes = Number(towerEyes.style.opacity) || 0;
                        // (looking back at us at the very end)
                        const roof = { x: r.left + r.width / 2 - W / 2, y: r.top + 1 - H / 2, size: r.width * 0.59, yaw: 42 - 26 * eyes, arm: 14 - swing };
                        // (long landed by the time the finale starts to move the ridge about)
                        const toRoof = zoom > 1.005 ? 0 : r.top / H - 0.74; // down before the letter can be sent
                        if (toRoof > 0) {
                            fly(offStreet, toRoof, street, roof);
                            front = true;
                        } else if (r.top > 0) {
                            n = { ...stand(roof, roof), eyes };
                            look = moonlit(0.95 * clamp(0, 1, (zoom - 1.05) / 0.7));
                            onTower = true;
                        }
                    }
                    stops.training.away = !training;
                    stops.path.away = !path;
                    stops.missions.away = !missions;
                    stops.tower.here = onTower;

                    canvas.style.zIndex = front ? "11" : "";
                    if (!n) {
                        if (!blank) beginFrame(canvas);
                        blank = true;
                        return;
                    }
                    blank = false;
                    const { ctx } = beginFrame(canvas);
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
            {/* Over the hero's ground but under its text and the sections */}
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
