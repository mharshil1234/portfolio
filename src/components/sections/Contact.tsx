"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLenis } from "lenis/react";
import { FaArrowRight } from "react-icons/fa";
import { sendEmail } from "@/lib/actions/send-email";
import { socials } from "@/data/content";
import { isStoryOn, useStoryMode } from "@/lib/story";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { CAMERA_EASE } from "@/lib/camera";
import { RevealHeading, Stagger } from "@/components/ui/motion";
import { Hanko, SectionHeader, Shuriken } from "@/components/ui/ninja";
import { Toast, type ToastState } from "@/components/ui/Toast";
import { stops } from "@/components/ninja/stops";
import { createFireworks, type Fireworks } from "@/components/story/fireworks";
import { EpilogueScene, KunaiShape } from "@/components/story/scenes";

const EMPTY = { name: "", email: "", message: "" };

function Field({
    name,
    label,
    value,
    onChange,
    type = "text",
    multiline = false,
}: {
    name: keyof typeof EMPTY;
    label: string;
    value: string;
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    type?: string;
    multiline?: boolean;
}) {
    const cls =
        "peer w-full resize-none border-b border-ink/25 bg-transparent pb-3 pt-7 text-lg text-ink outline-none transition-colors placeholder-transparent focus:border-ink";
    return (
        <div className="relative">
            {multiline ? (
                <textarea id={name} name={name} value={value} onChange={onChange} required rows={4} placeholder={label} className={cls} />
            ) : (
                <input id={name} name={name} type={type} value={value} onChange={onChange} required placeholder={label} className={cls} />
            )}
            <label
                htmlFor={name}
                className="pointer-events-none absolute left-0 top-1 text-xs uppercase tracking-[0.2em] text-ink/50 transition-all peer-placeholder-shown:top-7 peer-placeholder-shown:text-lg peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-1 peer-focus:text-xs peer-focus:uppercase peer-focus:tracking-[0.2em] peer-focus:text-seal"
            >
                {label}
            </label>
            <span className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-seal transition-transform duration-500 peer-focus:scale-x-100" />
        </div>
    );
}

export function Contact() {
    const [form, setForm] = useState(EMPTY);
    const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
    const [toast, setToast] = useState<ToastState>(null);
    const closeToast = useCallback(() => setToast(null), []);
    const paper = useRef<HTMLDivElement>(null);
    const bottomRod = useRef<HTMLDivElement>(null);
    const sent = useRef<HTMLDivElement>(null);
    const section = useRef<HTMLElement>(null);
    const topRod = useRef<HTMLDivElement>(null);
    const blade = useRef<HTMLDivElement>(null);
    const seal = useRef<HTMLDivElement>(null);
    const sparks = useRef<HTMLCanvasElement>(null);
    const heavens = useRef<HTMLCanvasElement>(null);
    /** The fire of a letter being sent, and what else is still playing of it (put out if the page is left) */
    const fire = useRef<Fireworks | null>(null);
    const playing = useRef<{ kill: () => void }[]>([]);
    /** Ends the show at once, if one is on */
    const cutShort = useRef<(() => void) | null>(null);
    useEffect(
        () => () => {
            cutShort.current?.();
            playing.current.forEach((t) => t.kill());
            fire.current?.clear();
            fire.current = null;
        },
        [],
    );

    const story = useStoryMode();
    const lenis = useLenis();
    /**
     * Story mode: the epilogue tower stands at the bottom right, sized by the section's height, so on narrower
     * screens it reaches in under the links. Keep the links clear of it: `--tower-clear` is how far the content
     * runs past the tower's left edge, padded off the links column. (Layout sizes only, so the finale's camera
     * transforms don't affect it.)
     */
    useEffect(() => {
        const sec = section.current;
        const tower = sec?.querySelector<SVGSVGElement>(".epi-tower");
        const content = sec?.querySelector<HTMLElement>(".contact-content");
        if (!sec || !tower || !content) return;
        const measure = () => {
            // (0 when the tower isn't shown: story off, or a small screen)
            const width = tower.clientWidth;
            const towerLeft = sec.clientWidth - window.innerWidth * 0.02 - width;
            const clear = width ? Math.max(0, Math.ceil(content.offsetLeft + content.offsetWidth - towerLeft + 24)) : 0;
            sec.style.setProperty("--tower-clear", `${clear}px`);
        };
        const ro = new ResizeObserver(measure);
        ro.observe(sec);
        ro.observe(tower);
        return () => ro.disconnect();
    }, [story]);

    /** The finale's hold, so "Send a scroll" can go back to where it began (the letter is in full view there). */
    const finaleHold = useRef<ScrollTrigger | null>(null);

    /**
     * Story mode finale: when the page bottoms out, the section holds while its content fades away and the
     * camera pans and zooms onto the ninja on the tower, bringing it to the centre with the moon swelling
     * behind it. Positions are measured each frame (the moon is still rising with the page scroll), and the
     * zooms are centred on the points being moved, so each only needs a translate.
     *
     * Then the ending, still held: the ninja turns its head back to the camera, eyes catching the light, and
     * the last line and the way on appear under it: write to me, or read the story again.
     */
    useGSAP(
        () => {
            if (!story) return;
            const mm = gsap.matchMedia();
            mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
                const sec = section.current!;
                const tower = sec.querySelector<SVGSVGElement>(".epi-tower");
                const focus = sec.querySelector<SVGCircleElement>(".epi-focus");
                const rig = document.querySelector<HTMLElement>(".sky-moon-rig");
                const moon = document.querySelector<HTMLElement>(".sky-moon");
                const content = sec.querySelector<HTMLElement>(".contact-content");
                if (!tower || !focus || !rig || !moon || !content) return;

                const eyes = sec.querySelector<SVGGElement>(".epi-eyes");
                const finale = sec.querySelector<HTMLElement>(".finale");
                if (!eyes || !finale) return;
                const words = finale.querySelector<HTMLElement>(".finale-words")!;
                const ways = finale.querySelector<HTMLElement>(".finale-ways")!;

                // Share of the hold spent on the camera move; the ending plays out over the rest
                const CAM = 140 / 240;
                /** Progress through [a, b] of the hold, 0..1. */
                const seg = (p: number, a: number, b: number) => gsap.utils.clamp(0, 1, (p - a) / (b - a));

                const ZOOM = 2.6; // the ninja
                // the moon: no taller than leaves room for the last line above it
                const moonZoom = () => Math.min(4.2, (window.innerHeight * 0.54) / moon.offsetWidth);
                const cam = { tx: 0, ty: 0, mx: 0, my: 0 };
                const centre = (el: Element) => {
                    const r = el.getBoundingClientRect();
                    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                };
                const ease = gsap.parseEase(CAMERA_EASE);
                const apply = (raw: number) => {
                    const p = gsap.utils.clamp(0, 1, raw / CAM);
                    const e = ease(p);
                    const W = window.innerWidth;
                    const H = window.innerHeight;
                    // where each point would be without the camera (the zooms are centred on them)
                    const f = centre(focus);
                    const n = { x: f.x - cam.tx, y: f.y - cam.ty };
                    const m0 = centre(moon);
                    const m = { x: m0.x - cam.mx, y: m0.y - cam.my };
                    // once the hold is over and the footer comes in, the whole picture rises with the page, a little less
                    // than the footer does so the last line keeps its room at the top
                    const past = Math.min(0, sec.getBoundingClientRect().bottom - H);
                    const lift = Math.min(-past * 0.5, H * 0.05);
                    const rise = past + lift;
                    cam.tx = (W / 2 - n.x) * e;
                    cam.ty = (H * 0.64 + rise - n.y) * e;
                    cam.mx = (W / 2 - m.x) * e;
                    cam.my = (H * 0.5 + rise - m.y) * e;
                    gsap.set(tower, { x: cam.tx, y: cam.ty, scale: 1 + (ZOOM - 1) * e, transformOrigin: "50% 20%" });
                    gsap.set(rig, {
                        x: cam.mx,
                        y: cam.my,
                        scale: 1 + (moonZoom() - 1) * e,
                        transformOrigin: "50% 50%",
                        filter: `brightness(${1 + 0.18 * e})`,
                    });
                    gsap.set(content, { autoAlpha: 1 - gsap.utils.clamp(0, 1, p / 0.3) });
                    ending(raw, rise, lift);
                };

                /** The ending's beats, at `raw` progress through the whole hold. */
                const ending = (raw: number, rise: number, lift: number) => {
                    // the look back: eyes open toward the camera, with a glint
                    const look = seg(raw, CAM + 0.06, CAM + 0.14);
                    gsap.set(eyes, { opacity: look, attr: { "stroke-width": 1.2 + 0.8 * Math.sin(Math.PI * look) } });
                    // the last line, in the dark sky just above the moon; on a screen too short for that it sits on
                    // the moon's face instead, in ink. Then the way on.
                    const line = seg(raw, CAM + 0.2, CAM + 0.27);
                    if (line > 0) {
                        const top = moon.getBoundingClientRect().top;
                        const h = words.offsetHeight;
                        const above = top - rise - h - 28 >= 12; // (settled while held, not changed by the footer coming in)
                        words.style.top = `${(above ? top - h - 28 : top + 36) - finale.getBoundingClientRect().top}px`;
                        words.style.color = above ? "" : "#14110f";
                        words.style.textShadow = above ? "" : "none";
                    }
                    gsap.set(words, { autoAlpha: line, y: -12 * (1 - line) });
                    gsap.set(ways, { autoAlpha: seg(raw, CAM + 0.27, CAM + 0.34), y: lift });
                };

                finaleHold.current = ScrollTrigger.create({
                    trigger: sec,
                    start: "bottom bottom",
                    end: "+=240%",
                    pin: true,
                    onUpdate: (self) => apply(self.progress),
                    onRefresh: (self) => apply(self.progress),
                });

                const hold = finaleHold.current;
                // and on through the footer, until the very end of the page
                const outro = ScrollTrigger.create({ start: () => hold.end, end: "max", onUpdate: () => hold.progress === 1 && apply(1) });
                // the moon may still be on its way up (after a jump to the end of the page), so keep it framed at rest too
                const follow = () => {
                    if (hold.progress > 0) apply(hold.progress);
                };
                gsap.ticker.add(follow);

                return () => {
                    gsap.ticker.remove(follow);
                    outro.kill();
                    gsap.set([tower, rig], { clearProps: "transform,filter" });
                    gsap.set(content, { clearProps: "opacity,visibility" });
                    gsap.set(eyes, { clearProps: "all" });
                    gsap.set([words, ways], { clearProps: "all" });
                    words.style.top = words.style.color = words.style.textShadow = "";
                    finaleHold.current = null;
                };
            });
            return () => mm.revert();
        },
        { scope: section, dependencies: [story], revertOnUpdate: true },
    );

    // The letter unfolds out of the depths toward the reader
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                gsap.fromTo(
                    ".letter",
                    { rotationX: -68, z: -700, transformPerspective: 1100, transformOrigin: "50% 0%" },
                    { rotationX: 0, z: 0, ease: "power2.out", scrollTrigger: { trigger: ".letter-stage", start: "top bottom", end: "top 50%", scrub: 0.6 } },
                );
            });
            return () => mm.revert();
        },
        { scope: section },
    );

    const onChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    /**
     * Story mode: the rolled-up letter is packed onto a kunai (a little scroll tied round the handle), which
     * arcs across to the ninja on the tower; it catches it, winds up and throws it off the screen toward the
     * moon. If the ninja is not on screen, the kunai is thrown straight off instead.
     */
    const deliverByBlade = (tl: gsap.core.Timeline, fx: Fireworks) => {
        const k = blade.current!;
        const alight = () => {
            if (!Number(gsap.getProperty(k, "opacity"))) return null;
            // at the ring on its tail, so the fire streams out behind it
            const size = Number(gsap.getProperty(k, "scale"));
            const turn = (Number(gsap.getProperty(k, "rotation")) * Math.PI) / 180;
            return { x: Number(gsap.getProperty(k, "x")) - Math.cos(turn) * 23 * size, y: Number(gsap.getProperty(k, "y")) - Math.sin(turn) * 23 * size, size };
        };
        const q = <T extends Element>(sel: string, root: ParentNode = k) => root.querySelector<T>(sel)!;
        const streak = q<HTMLElement>(".k-streak");
        const arm = section.current!.querySelector<SVGGElement>(".epi-arm");
        // the 3D ninja's hand when it plays the part (its arm follows the drawn one's), else the drawn one's
        const { playing: real, here } = stops.tower;
        const held = real ? document.querySelector(".ninja-held") : section.current!.querySelector(".epi-held");
        const hand = real ? document.querySelector(".ninja-hand") : section.current!.querySelector(".epi-hand");
        const centre = (el: Element) => {
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
        };
        const handNow = hand && (!real || here) ? centre(hand) : null;
        const ninjaInView = !!handNow && handNow.w > 0 && handNow.y > 40 && handNow.y < window.innerHeight - 20 && handNow.x < window.innerWidth;
        const rod = topRod.current!.getBoundingClientRect();
        const start = { x: rod.left + rod.width / 2, y: rod.bottom }; // (the middle of the rolled letter: its two rods, one against the other)
        const deg = (dy: number, dx: number) => (Math.atan2(dy, dx) * 180) / Math.PI;
        // the moon in the sky behind the page, if it is up and on screen
        const moon = document.querySelector<HTMLElement>(".sky-moon");
        const moonNow = moon && centre(moon);
        const moonInView =
            !!moon && !!moonNow && moonNow.w > 0 && moonNow.y > 0 && moonNow.y < window.innerHeight && Number(getComputedStyle(moon).opacity) > 0.5;
        /**
         * Throw the kunai (wherever it is) into the moon: it shrinks into the distance, then a glint flashes on
         * the moon and it brightens for a moment.
         */
        const throwAtMoon = (duration: number) => {
            const ping = document.querySelector<HTMLElement>(".k-ping")!;
            tl.set(streak, { scaleX: 0 })
                .to(k, {
                    x: () => centre(moon!).x,
                    y: () => centre(moon!).y,
                    scale: () => (gsap.getProperty(k, "scale") as number) * 0.15,
                    duration,
                    ease: "power3.out",
                })
                .to(streak, { scaleX: 1, duration: duration * 0.25, ease: "power1.out" }, "<")
                .to(streak, { scaleX: 0, duration: duration * 0.5, ease: "power1.in" }, "<0.25")
                .set(k, { autoAlpha: 0 })
                .call(() => {
                    fx.burn(null);
                    const at = centre(moon!);
                    fx.strike(at.x, at.y, at.w / 2);
                    playing.current.push(...fx.show());
                })
                .set(ping, { autoAlpha: 1, x: () => centre(moon!).x, y: () => centre(moon!).y, scale: 0, rotate: 0 })
                .to(ping, { scale: 2.6, rotate: 90, duration: 0.18, ease: "power2.out" })
                .fromTo(moon, { filter: "brightness(2.4)" }, { filter: "brightness(1)", duration: 1.6, ease: "power2.out", clearProps: "filter", immediateRender: false }, "<")
                .to(ping, { scale: 0, rotate: 180, autoAlpha: 0, duration: 0.35, ease: "power2.in" });
        };
        /** Fly off the screen from wherever the kunai is, along `angle`, leaving a streak. */
        const throwOff = (angle: number, duration: number) => {
            const far = Math.hypot(window.innerWidth, window.innerHeight) + 300;
            tl.set(streak, { scaleX: 0 })
                .to(k, {
                    x: () => (gsap.getProperty(k, "x") as number) + Math.cos((angle * Math.PI) / 180) * far,
                    y: () => (gsap.getProperty(k, "y") as number) + Math.sin((angle * Math.PI) / 180) * far,
                    duration,
                    ease: "power2.in",
                })
                .to(streak, { scaleX: 1, duration: duration * 0.4, ease: "power1.out" }, "<")
                .set(k, { autoAlpha: 0 })
                .call(() => {
                    fx.burn(null);
                    playing.current.push(...fx.show());
                });
        };

        // 1. Pack: a little scroll pops out of the rod, the kunai slides through it, the cord ties it on, a glint
        tl.set(k, { autoAlpha: 1, x: start.x, y: start.y, rotate: 0, scale: 1 })
            .set(streak, { scaleX: 0 })
            .fromTo(q(".k-scroll"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.3, ease: "back.out(2.5)" })
            .fromTo(q(".k-steel"), { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: "power3.out" })
            .fromTo(q(".k-tie"), { scaleY: 0, transformOrigin: "50% 50%" }, { scaleY: 1, duration: 0.15, ease: "back.out(3)" })
            .fromTo(
                q(".k-glint"),
                { scale: 0, rotate: 0, transformOrigin: "50% 50%" },
                { scale: 1, rotate: 90, duration: 0.16, ease: "power2.out", yoyo: true, repeat: 1 },
            )
            // and it catches fire
            .call(() => {
                fx.hit(start.x, start.y, 0.7);
                fx.burn(alight);
            });

        if (!ninjaInView || !arm || !held || !hand) {
            const aim = moonInView ? deg(moonNow.y - start.y + 30, moonNow.x - start.x) : -25;
            tl.to(k, { y: start.y - 30, rotate: aim, duration: 0.3, ease: "power2.out" });
            if (moonInView) throwAtMoon(0.9);
            else throwOff(-25, 0.6);
            return;
        }

        // 2. Pass: rise, aim, then a point-first lob into the ninja's hand, shrinking to the size it is held at
        // (the held kunai is drawn at half scale in the tower's 640-unit-tall drawing)
        const tower = arm.ownerSVGElement!.getBoundingClientRect();
        const heldScale = (tower.height / 640) * 0.5;
        const lift = { x: start.x, y: start.y - 36 };
        // a high lob, but never over the top of the screen
        const LOB = gsap.utils.clamp(30, 160, Math.min(lift.y, handNow.y) - 50);
        tl.to(k, { y: lift.y, rotate: deg(handNow.y - lift.y - 4 * LOB, handNow.x - lift.x), duration: 0.35, ease: "power2.out" });
        const fly = { p: 0 };
        let to = { x: 0, y: 0 };
        tl.to(fly, {
            p: 1,
            duration: 0.8,
            ease: "power1.in",
            onStart: () => {
                to = centre(hand); // the tower drifts with the scroll: aim at where the hand is now
            },
            onUpdate: () => {
                const p = fly.p;
                const dx = to.x - lift.x;
                const dy = to.y - lift.y;
                gsap.set(k, {
                    x: lift.x + dx * p,
                    y: lift.y + dy * p - LOB * 4 * p * (1 - p),
                    rotate: deg(dy - LOB * 4 * (1 - 2 * p), dx),
                    scale: 1 + (heldScale - 1) * p,
                });
            },
        });

        // 3. Catch (with a little recoil), wind the arm back behind, then an overhand whip that lets go pointing at
        // the moon. The arm rests pointing 76deg (down at the side); angles only increase from the wind-up on,
        // so the arm swings up over the shoulder and follows through to rest, a full turn later.
        const REST = 76;
        const WIND = 165; // back, behind the ninja (it faces right)
        let throwAngle = moonInView ? deg(moonNow.y - handNow.y, moonNow.x - handNow.x) : -32;
        const releaseAt = throwAngle;
        while (throwAngle <= WIND + 30) throwAngle += 360;
        tl.set(k, { autoAlpha: 0 })
            .call(() => {
                const at = centre(hand);
                fx.hit(at.x, at.y, 0.9);
                // still burning in its hand
                fx.burn(() => alight() ?? { ...centre(hand), size: 0.25 });
            })
            .set(held, { autoAlpha: 1 })
            .set(arm, { rotate: 0, transformOrigin: "50% 50%" })
            .to(arm, { rotate: 14, duration: 0.08, ease: "power2.out" })
            .to(arm, { rotate: 0, duration: 0.25, ease: "power2.inOut" })
            .to(arm, { rotate: WIND - REST, duration: 0.5, ease: "power2.inOut" }, "+=0.1")
            .to(arm, { rotate: throwAngle - REST, duration: 0.16, ease: "power4.in" })
            .set(held, { autoAlpha: 0 }, "-=0.03")
            .set(
                k,
                {
                    autoAlpha: 1,
                    x: () => centre(held).x,
                    y: () => centre(held).y,
                    rotate: () => (moonInView ? deg(centre(moon!).y - centre(held).y, centre(moon!).x - centre(held).x) : releaseAt),
                    scale: heldScale,
                },
                "<",
            )
            .call(() => {
                const at = centre(hand);
                fx.hit(at.x, at.y, 1.2);
            });
        if (moonInView) throwAtMoon(0.8);
        else throwOff(releaseAt, 0.5);
        // follow through, round and down to rest (a full turn on from where it started)
        tl.to(arm, { rotate: 360, duration: 0.6, ease: "power2.out" }, moonInView ? "<-0.5" : "<").set(arm, { rotate: 0 });
    };

    /** No ninja to carry it (story off, or a small screen): the rolled letter goes up like a rocket. */
    const deliverByRocket = (tl: gsap.core.Timeline, fx: Fireworks) => {
        const at = { x: 0, y: 0, size: 0.9 };
        tl.call(() => {
            const rod = topRod.current!.getBoundingClientRect();
            at.x = rod.left + rod.width / 2;
            at.y = rod.bottom;
            fx.hit(at.x, at.y, 1.1);
            fx.burn(() => at);
        })
            .to(at, { y: -60, duration: 0.7, ease: "power2.in" }, "+=0.12")
            .call(() => {
                fx.burn(null);
                playing.current.push(...fx.show());
            });
    };

    /**
     * Press a seal onto the letter, roll it up into its top rod (message still written on it) and send it off in
     * flames: on a kunai in story mode (see `deliverByBlade`), else as a rocket. Under the fireworks, stamp a SENT
     * seal with a confirmation line, then unroll a fresh, empty sheet. Resolves when finished: true
     if it was seen through, false if it was cut short (the reader went to another tab, where nothing moves, or it
     somehow stalled), with everything put straight to how it ends.
     */
    const playDelivered = async () => {
        // all of it happens at the top of the letter: bring that into view if the reader has scrolled past it
        if (topRod.current!.getBoundingClientRect().top < 90) {
            const y = topRod.current!.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
            if (lenis) lenis.scrollTo(y, { duration: 0.6 });
            else window.scrollTo({ top: y, behavior: "smooth" });
            await new Promise((r) => setTimeout(r, 700));
        }
        if (!paper.current || document.hidden) return false;
        const fx = (fire.current ??= createFireworks(sparks.current!, heavens.current!));
        playing.current = [];
        return new Promise<boolean>((resolve) => {
            const h = paper.current!.offsetHeight;
            const roll = { duration: 0.8, ease: "power3.inOut" };
            const hitAt = (el: Element, size: number) => {
                const r = el.getBoundingClientRect();
                fx.hit(r.left + r.width / 2, r.top + r.height / 2, size, "ink");
            };
            const tl = gsap.timeline({ onComplete: () => settle(true) });
            const settle = (seen: boolean) => {
                if (!cutShort.current) return;
                cutShort.current = null;
                window.clearTimeout(stalled);
                document.removeEventListener("visibilitychange", left);
                if (!seen) {
                    playing.current.forEach((t) => t.kill());
                    fx.clear();
                    tl.progress(1, true).kill();
                }
                resolve(seen);
            };
            const left = () => document.hidden && settle(false);
            const stalled = window.setTimeout(() => settle(false), 20000);
            cutShort.current = () => settle(false);
            document.addEventListener("visibilitychange", left);
            tl.fromTo(seal.current, { autoAlpha: 0, scale: 3.4, rotate: -40 }, { autoAlpha: 1, scale: 1, rotate: -10, duration: 0.32, ease: "power4.in" })
                .call(() => hitAt(seal.current!, 1.6))
                // the letter takes the blow
                .fromTo(".letter-stage", { y: 9, rotate: 0.5 }, { y: 0, rotate: 0, duration: 0.5, ease: "elastic.out(1.1, 0.3)", immediateRender: false, clearProps: "transform" })
                .addLabel("roll", "-=0.1")
                .fromTo(paper.current, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", ...roll, immediateRender: false }, "roll")
                .to(bottomRod.current, { y: -h, ...roll }, "roll")
                .add(() => setForm(EMPTY))
                .set(seal.current, { autoAlpha: 0 });
            const byBlade = isStoryOn() && !!blade.current;
            if (byBlade) deliverByBlade(tl, fx);
            else deliverByRocket(tl, fx);
            tl.fromTo(sent.current, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" })
                .fromTo(
                    sent.current!.querySelector(".hanko"),
                    { scale: 3.2, opacity: 0, rotate: -30 },
                    { scale: 1, opacity: 1, rotate: -8, duration: 0.28, ease: "power4.in" },
                    "<0.1",
                )
                .call(() => hitAt(sent.current!.querySelector(".hanko")!, 0.9))
                .to(sent.current, { autoAlpha: 0, duration: 0.3 }, byBlade ? "+=3" : "+=4.2") // (until the fireworks are over)
                .to(paper.current, { clipPath: "inset(0% 0% 0% 0%)", ...roll, duration: 0.9 })
                .to(bottomRod.current, { y: 0, ...roll, duration: 0.9 }, "<")
                .set([paper.current, bottomRod.current], { clearProps: "clipPath,transform" });
        });
    };

    const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (status !== "idle") return;
        setStatus("sending");
        setToast(null);
        const noReply = "No reply from the server, so I can't tell if it was sent. Please try again, or email me directly.";
        const res = await Promise.race([
            sendEmail(form),
            new Promise<{ success: false; error: string }>((r) => setTimeout(() => r({ success: false, error: noReply }), 20000)),
        ]).catch(() => ({ success: false as const, error: noReply }));
        if (!res.success) {
            setToast({ type: "error", message: res.error });
            setStatus("idle");
            return;
        }
        // It is sent, whatever becomes of the show
        setStatus("sent");
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const seen = !still && (await playDelivered().catch(() => false));
        if (!seen) {
            setToast({ type: "success", message: "Message sent! I'll get back to you soon." });
            setForm(EMPTY);
        }
        setStatus("idle");
    };

    return (
        <>
            {/* Story mode: the kunai that carries the rolled-up letter (a point on screen: its handle), and the
                glint where it strikes the moon. Outside the section: the finale pins it, and a pinned (transformed)
                parent would make these fixed elements, and the Toast, position against it instead of the screen. */}
            <div ref={blade} className="story-only pointer-events-none invisible fixed left-0 top-0 z-50 opacity-0" aria-hidden>
                <div className="k-streak absolute right-[21px] top-[-1px] h-[2px] w-[280px] origin-right bg-gradient-to-l from-white/70 to-transparent" />
                <svg viewBox="0 0 100 30" className="absolute -left-[31px] -top-[15px] h-[30px] w-[100px] overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]">
                    <KunaiShape />
                    <path className="k-glint" d="M99 3 L101 13 L111 15 L101 17 L99 27 L97 17 L87 15 L97 13 Z" fill="#fff" />
                </svg>
            </div>
            <div className="k-ping story-only pointer-events-none invisible fixed left-0 top-0 z-50 opacity-0" aria-hidden>
                <svg viewBox="-20 -20 40 40" className="absolute -left-6 -top-6 h-12 w-12 drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]">
                    <path d="M0 -20 L3 -3 L20 0 L3 3 L0 20 L-3 3 L-20 0 L-3 -3 Z" fill="#fff" />
                </svg>
            </div>

            {/* The fire of sending it: the fireworks go off in the sky behind the page, the sparks fly over it */}
            <canvas ref={heavens} className="pointer-events-none fixed inset-0 z-[5] h-full w-full" aria-hidden />
            <canvas ref={sparks} className="pointer-events-none fixed inset-0 z-[49] h-full w-full" aria-hidden />

            <Toast toast={toast} onClose={closeToast} />

            {/* The finale pins the section, wrapping it in a spacer; this wrapper keeps that out of React's way */}
            <div>
                <section id="contact" ref={section} className="relative z-10 px-6 py-32 sm:py-40">
                    <EpilogueScene />

                    {/* Story mode: the finale's ending, laid over the held screen (the section's bottom screenful,
                        which is what the pin holds in view). Driven by the finale above. */}
                    <div className="finale story-only pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden h-[100svh] overflow-hidden md:block">
                        <p className="finale-words invisible absolute inset-x-0 top-0 text-center text-3xl font-black tracking-tight text-white opacity-0 [text-shadow:0_2px_16px_rgba(0,0,0,0.9)] lg:text-5xl">
                            The next mission is yours.
                        </p>
                        <div className="finale-ways invisible pointer-events-auto absolute inset-x-0 bottom-[8vh] flex justify-center gap-3 opacity-0">
                            <button
                                onClick={() => lenis?.scrollTo(finaleHold.current?.start ?? paper.current!, { duration: 1.6 })}
                                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-105"
                            >
                                Send a scroll
                            </button>
                            <button
                                onClick={() => lenis?.scrollTo(0, { duration: 2.4 })}
                                className="rounded-full border border-white/25 bg-black/30 px-6 py-3 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-white/10"
                            >
                                Read it again
                            </button>
                        </div>
                    </div>

                    <div className="contact-content mx-auto max-w-7xl">
                        <SectionHeader number="05" label="Send a scroll" title="Let's build" accent="#34d399" />
                        <RevealHeading
                            text="something cool."
                            delay={0.15}
                            className="text-5xl font-black leading-[0.95] tracking-tight text-orange-400 sm:text-6xl lg:text-7xl"
                        />

                        <div className="mt-20 grid gap-16 lg:grid-cols-[3fr_2fr]">
                            {/* The letter */}
                            <div className="letter-stage">
                            <div className="letter relative">
                                <div ref={topRod} className="rod-h relative z-10 -mx-2 h-3 rounded-full" />

                                {/* Confirmation shown under the rolled-up letter */}
                                <div
                                    ref={sent}
                                    role="status"
                                    className="invisible absolute inset-x-0 top-10 flex items-center justify-center gap-5 opacity-0"
                                >
                                    <Hanko size={72} rotate={-8}>
                                        SENT
                                    </Hanko>
                                    <div>
                                        <p className="text-2xl font-black">Message sent.</p>
                                        <p className="text-white/60">I&apos;ll get back to you soon.</p>
                                    </div>
                                </div>

                                <div ref={paper} className="paper relative px-7 pb-10 pt-8 text-ink sm:px-10">
                                    <div ref={seal} className="pointer-events-none invisible absolute bottom-8 right-8 z-10 opacity-0 sm:right-12" aria-hidden>
                                        <Hanko size={104} rotate={0}>
                                            <Shuriken size={60} />
                                        </Hanko>
                                    </div>
                                    <p className="mb-2 text-2xl font-black italic text-ink/80">Dear Harshil,</p>
                                    <p className="mb-6 text-sm text-ink/55">Write me a message. I read every one.</p>
                                    <form onSubmit={onSubmit} className="space-y-8">
                                        <div className="grid gap-8 sm:grid-cols-2">
                                            <Field name="name" label="Your name" value={form.name} onChange={onChange} />
                                            <Field name="email" label="Email" type="email" value={form.email} onChange={onChange} />
                                        </div>
                                        <Field name="message" label="Tell me about your idea" value={form.message} onChange={onChange} multiline />
                                        <button
                                            type="submit"
                                            disabled={status !== "idle"}
                                            className="group inline-flex items-center gap-3 rounded-sm bg-ink py-2 pl-2 pr-6 font-semibold text-paper transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            <Hanko size={38} rotate={-4}>
                                                <Shuriken size={20} />
                                            </Hanko>
                                            {status === "sent" ? (
                                                "Sent"
                                            ) : status === "sending" ? (
                                                <>
                                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-paper/20 border-t-paper" />
                                                    Sending...
                                                </>
                                            ) : (
                                                <>
                                                    Send message
                                                    <FaArrowRight className="transition-transform group-hover:translate-x-1" />
                                                </>
                                            )}
                                        </button>
                                    </form>
                                </div>
                                <div ref={bottomRod} className="rod-h relative z-10 -mx-2 h-3 rounded-full" />
                            </div>
                            </div>

                            <Stagger className="flex flex-col justify-end pr-[var(--tower-clear,0px)]">
                                <p className="reveal mb-6 text-white/60">Or find me around the internet:</p>
                                <ul className="divide-y divide-white/10 border-y border-white/10">
                                    {socials.map((s) => (
                                        <li key={s.label} className="reveal">
                                            <a
                                                href={s.href}
                                                target={s.href.startsWith("http") ? "_blank" : undefined}
                                                rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                                className="group flex items-center justify-between py-5"
                                            >
                                                <span>
                                                    <span className="block text-2xl font-bold transition-transform duration-300 group-hover:translate-x-2">
                                                        {s.label}
                                                    </span>
                                                    <span className="block text-sm text-white/50">{s.handle}</span>
                                                </span>
                                                <FaArrowRight className="-rotate-45 text-white/40 transition-all duration-300 group-hover:rotate-0 group-hover:text-orange-400" />
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </Stagger>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
