"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { isIntroDone, markIntroDone } from "@/lib/intro";
import { INK } from "@/components/story/ninja3d";
import { beginFrame } from "@/components/story/stage";
import { Hanko, Shuriken } from "@/components/ui/ninja";
import { createScene, finalFrame } from "./ninjaScene";

/**
 * Full-screen landing intro on "paper", in 3D: the ninja sprints at us down a corridor of torii gates and leaps;
 * time stops while the camera swings right round it; then it drives a blazing sword into the ground, which breaks
 * open toward us. The paper burns away from the blade, revealing the site, where the same ninja waits in the hero.
 */
export function Intro() {
    const root = useRef<HTMLDivElement>(null);
    const edge = useRef<HTMLDivElement>(null);
    const tlRef = useRef<gsap.core.Timeline | null>(null);
    const doneRef = useRef(false);
    const [gone, setGone] = useState(false);
    const lenis = useLenis();
    const lenisRef = useRef(lenis);

    // Lock scrolling while the intro plays (Lenis may initialise after this component)
    useEffect(() => {
        lenisRef.current = lenis;
        if (lenis && !doneRef.current && !isIntroDone()) lenis.stop();
    }, [lenis]);

    const finish = () => {
        if (doneRef.current) return;
        doneRef.current = true;
        tlRef.current?.kill();
        lenisRef.current?.start();
        markIntroDone();
        setGone(true);
    };

    useGSAP(
        () => {
            if (isIntroDone()) {
                setGone(true);
                return;
            }
            const overlay = root.current!;
            const canvas = overlay.querySelector<HTMLCanvasElement>(".intro-scene")!;
            const scene = createScene({ ninja: INK, ink: "#14110f", gate: ["#a81a1c", "#d8402c", "#5e0d10"], crack: "#ff6a1a" });

            // The shot everything ends on (the hero's), and the one it starts from: far down the corridor, running at us
            const end = finalFrame(window.innerWidth >= 768);
            const s = finalFrame(window.innerWidth >= 768);
            const { cam, at, ninja } = s;
            Object.assign(ninja, { yaw: 0, kneel: 0, run: 1, stride: 0, ground: 1, crouch: 0, leap: 0, fly: 0, wind: 0.85 });
            Object.assign(ninja.sword, { gripY: 0.36, gripZ: 0.3, angle: 20, length: 0.98, heat: 0.25 });
            Object.assign(at, { x: 0, y: 0, z: -36 });
            Object.assign(cam, { tx: 0, ty: 1.2, tz: -5, dist: 7, az: 0, el: 3, roll: -5, ox: 0.5, oy: 0.52 });
            Object.assign(s, { floor: 1, gates: 1, embers: 0, cracks: 0 });

            let impact = { x: 0, y: 0 };
            const shake = { power: 0 };
            const burn = { r: 0 };
            const paintBurn = () => {
                const at = `circle at ${impact.x}px ${impact.y}px`;
                const mask = `radial-gradient(${at}, transparent ${burn.r}px, #000 ${burn.r + 30}px)`;
                overlay.style.maskImage = mask;
                overlay.style.webkitMaskImage = mask;
                edge.current!.style.background = `radial-gradient(${at}, transparent ${Math.max(burn.r - 30, 0)}px, rgba(255,190,90,0.95) ${burn.r}px, rgba(255,90,20,0.6) ${burn.r + 16}px, transparent ${burn.r + 60}px)`;
            };
            const draw = (time: number) => {
                const { ctx, w, h } = beginFrame(canvas);
                // a violent, quickly dying rattle: position and tilt
                const jolt = shake.power ** 2 * h * 0.055;
                ctx.translate(Math.sin(time * 97) * jolt, Math.cos(time * 83) * jolt);
                ctx.rotate(Math.sin(time * 71) * shake.power ** 2 * 0.035);
                impact = scene(ctx, w, h, s, time);
            };
            gsap.ticker.add(draw);

            const tl = gsap.timeline({ onComplete: finish });
            tlRef.current = tl;

            // ---- 1. The run: down the corridor of gates, straight at the camera
            tl.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0)
                .to(at, { z: -7, duration: 1.05, ease: "power1.in" }, 0)
                .to(ninja, { stride: 24, duration: 1.05, ease: "power1.in" }, 0)
                .to(cam, { dist: 5.2, roll: 4, el: 1, duration: 1.05, ease: "power1.inOut" }, 0);

            // ---- 2. The leap, and time stops: the camera swings all the way round, among the drops hanging in the air
            tl.addLabel("leap", 1.02)
                .to(ninja, { run: 0, leap: 1, ground: 0, duration: 0.22, ease: "power2.out" }, "leap")
                .to(at, { y: 2.75, duration: 0.4, ease: "power3.out" }, "leap")
                .to(at, { z: -2.2, duration: 1.5, ease: "power2.out" }, "leap")
                .to(at, { y: 3.05, duration: 0.95, ease: "sine.out" }, "leap+=0.4")
                .to(ninja.sword, { gripY: 1.02, gripZ: 0.02, angle: 148, heat: 1, duration: 0.42, ease: "power2.out" }, "leap+=0.05")
                .to(cam, { tz: -2.2, ty: 3.35, dist: 4, duration: 0.55, ease: "power2.inOut" }, "leap")
                .to(cam, { az: 360, duration: 1.4, ease: "power2.inOut" }, "leap+=0.08")
                .to(cam, { el: -20, roll: -9, duration: 0.7, ease: "sine.inOut" }, "leap+=0.05")
                .to(cam, { el: 16, roll: 6, duration: 0.65, ease: "sine.inOut" }, "leap+=0.75")
                .to(s, { drops: 1, duration: 0.2 }, "leap+=0.15")
                .to(ninja, { wind: 0.3, duration: 0.5 }, "leap+=0.3");

            // ---- 3. The cut: a last draw back at the top, then down in a blink, the blade's arc tearing after it
            tl.addLabel("strike", "leap+=1.62")
                .to(ninja.sword, { angle: 196, gripY: 0.98, gripZ: -0.12, duration: 0.24, ease: "power2.out" }, "strike-=0.24")
                .to(at, { y: 3.4, duration: 0.24, ease: "power2.out" }, "strike-=0.24")
                .to(cam, { ty: 3.7, dist: 4.5, duration: 0.24, ease: "power2.out" }, "strike-=0.24")
                .to(s, { drops: 0, duration: 0.1 }, "strike-=0.04")
                .set(s, { trail: 1 }, "strike-=0.01")
                .to(ninja, { yaw: end.ninja.yaw, leap: 0, kneel: 1, ground: 1, duration: 0.12, ease: "power2.in" }, "strike")
                .to(at, { ...end.at, duration: 0.12, ease: "power3.in" }, "strike")
                .to(ninja.sword, { gripY: end.ninja.sword.gripY, gripZ: end.ninja.sword.gripZ, angle: -90, length: end.ninja.sword.length, duration: 0.12, ease: "power1.in" }, "strike")
                .to(cam, { tx: 0, ty: 0.62, tz: 0, dist: 2.7, el: 3, roll: -7, duration: 0.13, ease: "power3.in" }, "strike");

            // ---- 4. Impact: time stops dead on two stark frames, every line pointing at the blade
            tl.addLabel("impact", "strike+=0.13")
                .set(s, { trail: 0, lines: 1, cracks: 0.35, flare: 0.5 }, "impact")
                .set(overlay, { filter: "invert(1) grayscale(1) contrast(1.8)" }, "impact")
                .set(cam, { dist: 2.35, roll: 5 }, "impact+=0.1")
                .set(overlay, { filter: "grayscale(1) contrast(3)" }, "impact+=0.1")
                .set(overlay, { filter: "none" }, "impact+=0.2")
                .addLabel("hit", "impact+=0.2");

            // ---- 5. Release: the ground heaves and bursts toward us, hangs a moment in slow motion, then comes down
            // while a wave runs out through the floor and the gates; the camera is thrown back to the closing shot
            tl.fromTo(".flash", { opacity: 0.9 }, { opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, "hit")
                .fromTo(s, { burst: 0 }, { burst: 0.36, duration: 0.16, ease: "power2.out", immediateRender: false }, "hit")
                .to(s, { burst: 0.62, duration: 0.55, ease: "none" }, "hit+=0.16")
                .to(s, { burst: 1.9, duration: 0.95, ease: "power1.in" }, "hit+=0.71")
                .to(s, { lines: 0, duration: 0.3, ease: "power2.out" }, "hit")
                .to(s, { flare: 1, duration: 0.07, ease: "power2.out" }, "hit")
                .to(s, { flare: 0, duration: 0.95, ease: "power2.in" }, "hit+=0.12")
                .to(s, { heave: 1, duration: 0.14, ease: "back.out(2.2)" }, "hit")
                .to(s, { heave: 0, duration: 0.6, ease: "power2.in" }, "hit+=0.7")
                .to(s, { cracks: 1, duration: 0.4, ease: "power3.out" }, "hit")
                .to(s, { embers: 1, duration: 0.5 }, "hit+=0.1")
                .fromTo(shake, { power: 1 }, { power: 0, duration: 1, ease: "power2.out", immediateRender: false }, "hit")
                .to(cam, { dist: 5.4, ty: 0.9, el: 13, roll: -3, duration: 0.6, ease: "expo.out" }, "hit")
                .to(cam, { ...end.cam, az: 360, duration: 0.95, ease: "power2.inOut" }, "hit+=0.62")
                .to(s, { gates: 0, floor: 0, duration: 0.7 }, "hit+=0.95")
                .to(ninja, { wind: 1, duration: 0.08 }, "hit")
                .to(ninja, { wind: 0, duration: 0.8, ease: "power1.inOut" }, "hit+=0.5")
                .fromTo(
                    ".stamp",
                    { z: 1100, rotationX: -70, rotationZ: -40, opacity: 0, transformPerspective: 1200 },
                    { z: 0, rotationX: 0, rotationZ: 0, opacity: 1, duration: 0.32, ease: "power3.in" },
                    "hit+=1.25",
                );

            // Paper burns away from the blade
            tl.addLabel("burn", "hit+=1.85")
                .to(burn, { r: () => Math.hypot(innerWidth, innerHeight) + 80, duration: 1.1, ease: "power2.in", onUpdate: paintBurn }, "burn+=0.01")
                .to(".skip", { opacity: 0, duration: 0.2 }, "burn");

            const skip = (e: Event) => {
                if (e instanceof KeyboardEvent && ["Tab", "Shift", "Alt", "Control", "Meta"].includes(e.key)) return;
                finish();
            };
            window.addEventListener("keydown", skip);
            overlay.addEventListener("pointerdown", skip);
            return () => {
                gsap.ticker.remove(draw);
                window.removeEventListener("keydown", skip);
                overlay.removeEventListener("pointerdown", skip);
            };
        },
        { scope: root },
    );

    if (gone) return null;

    return (
        <>
            <div ref={root} className="intro-overlay fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-[#ebe3d3]" role="presentation">
                {/* Paper texture + vignette */}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(60,40,20,0.35))]" />
                <div className="grain !absolute !opacity-[0.12]" />
                <canvas className="intro-scene pointer-events-none absolute inset-0 h-full w-full opacity-0" />
                <div className="stamp pointer-events-none absolute left-[12vw] top-[38vh] opacity-0">
                    <Hanko size={132} rotate={-8}>
                        <Shuriken size={76} />
                    </Hanko>
                </div>
                <div className="flash pointer-events-none absolute inset-0 bg-white opacity-0" />
                <p className="skip pointer-events-none absolute bottom-6 right-6 font-mono text-[11px] uppercase tracking-[0.3em] text-black/40">
                    Click or press any key to skip
                </p>
            </div>
            <div ref={edge} className="intro-overlay pointer-events-none fixed inset-0 z-[101]" />
        </>
    );
}
