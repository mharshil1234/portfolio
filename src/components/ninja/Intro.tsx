"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { isIntroDone, markIntroDone } from "@/lib/intro";
import { NinjaStage, NINJA_IMPACT } from "./NinjaStage";

/**
 * Full-screen landing intro on "paper": the ninja leaps in, slashes down and drives a
 * blazing sword into the ground; the paper then burns away from the impact point,
 * revealing the site (where the same ninja waits in the hero).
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
            const q = gsap.utils.selector(root);
            const overlay = root.current!;
            const svg = root.current!.querySelector("svg")!;

            // Initial state
            const leapFrom = { x: 260, y: -440, rotate: 28, transformOrigin: "50% 50%" };
            gsap.set(q(".stage"), { opacity: 1 });
            gsap.set(q(".pose-a"), { opacity: 1, ...leapFrom });
            gsap.set(q(".ghost"), { ...leapFrom });
            gsap.set(q(".cam"), { svgOrigin: `${NINJA_IMPACT.x} ${NINJA_IMPACT.y}`, scale: 1 });
            gsap.set(q(".ground"), { scaleX: 0, transformOrigin: "50% 50%" });
            gsap.set(q(".splat"), { scale: 0, transformOrigin: "50% 50%" });
            gsap.set(q(".shock"), { scale: 0.2, opacity: 0, transformOrigin: "50% 50%" });
            gsap.set(q(".stamp"), { scale: 3, opacity: 0, transformOrigin: "50% 50%" });
            gsap.set(q(".glint"), { scale: 0, transformOrigin: "50% 50%" });
            gsap.set(q(".sfx"), { scale: 2.6, rotate: -26, transformOrigin: "50% 50%" });
            root.current!.querySelectorAll<SVGPathElement>(".crack").forEach((el) => {
                const len = el.getTotalLength();
                gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
            });

            const burn = { r: 0, cx: 0, cy: 0, max: 0 };
            const paintBurn = () => {
                const at = `circle at ${burn.cx}px ${burn.cy}px`;
                const mask = `radial-gradient(${at}, transparent ${burn.r}px, #000 ${burn.r + 30}px)`;
                overlay.style.maskImage = mask;
                overlay.style.webkitMaskImage = mask;
                edge.current!.style.background = `radial-gradient(${at}, transparent ${Math.max(burn.r - 30, 0)}px, rgba(255,190,90,0.95) ${burn.r}px, rgba(255,90,20,0.6) ${burn.r + 16}px, transparent ${burn.r + 60}px)`;
            };

            const tl = gsap.timeline({ onComplete: finish });
            tlRef.current = tl;

            // ---- 1. Leap in, trailed by fading afterimages
            tl.to(q(".ground"), { scaleX: 1, duration: 0.5, ease: "power2.out" }, 0)
                .to(q(".speed"), { opacity: 0.9, duration: 0.3 }, 0.15)
                .to(q(".pose-a"), { x: 0, y: 0, rotate: 0, duration: 0.65, ease: "power3.out" }, 0.15);
            q(".ghost").forEach((g, i) => {
                tl.fromTo(g, { opacity: 0.3 - i * 0.09 }, { x: 0, y: 0, rotate: 0, duration: 0.65, ease: "power3.out" }, 0.2 + i * 0.05).to(
                    g,
                    { opacity: 0, duration: 0.2 },
                    0.62 + i * 0.04,
                );
            });

            // ---- 2. Hang time: everything slows, the camera leans in, the blade glints
            tl.addLabel("hang", 0.8)
                .to(q(".pose-a"), { y: -18, duration: 0.42, ease: "sine.inOut" }, "hang")
                .to(q(".speed"), { opacity: 0.25, duration: 0.42 }, "hang")
                .to(q(".cam"), { scale: 1.07, duration: 0.55, ease: "power1.inOut" }, "hang")
                .to(q(".glint"), { scale: 1.2, rotate: 90, duration: 0.18, ease: "power2.out" }, "hang+=0.06")
                .to(q(".glint"), { scale: 0, rotate: 180, duration: 0.16, ease: "power2.in" }, ">")
                // Wind-up: the sword drawn further back before the cut
                .to(q(".pose-a"), { y: -34, rotate: -7, duration: 0.14, ease: "power2.out" }, "hang+=0.42");

            // ---- 3. The cut: one beat of the mid-swing pose while the blade's arc tears across
            // The arc starts tearing from the raised blade a moment before the body follows through
            tl.addLabel("strike", "hang+=0.6")
                .set(q(".smear"), { opacity: 1 }, "strike-=0.04")
                .fromTo(q(".smear-reveal"), { attr: { height: 0 } }, { attr: { height: 520 }, duration: 0.1, ease: "power2.in" }, "strike-=0.04")
                .set(q(".pose-a"), { opacity: 0 }, "strike")
                .set(q(".pose-swing"), { opacity: 1 }, "strike")
                .set(q(".speed"), { opacity: 0 }, "strike")
                .set(q(".pose-swing"), { opacity: 0 }, "strike+=0.07")
                .set(q(".pose-b"), { opacity: 1 }, "strike+=0.07");

            // ---- 4. Impact frame: the page inverts for an instant and time stops (hit-stop)
            tl.addLabel("impact", "strike+=0.08")
                .set(overlay, { filter: "invert(1) grayscale(1) contrast(1.6)" }, "impact")
                .set(q(".focus"), { opacity: 1 }, "impact")
                .set(overlay, { filter: "none" }, "impact+=0.09")
                .addLabel("hit", "impact+=0.1");

            // ---- 5. Release: shake, camera punch, cracks, sparks, dust, debris, a cooling blade, and the 斬 stamp
            tl.fromTo(q(".flash"), { opacity: 0.85 }, { opacity: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, "hit")
                .to(q(".focus"), { opacity: 0, duration: 0.55, ease: "power2.out" }, "hit")
                .to(q(".smear"), { opacity: 0, duration: 0.25 }, "hit")
                .to(
                    q(".stage"),
                    {
                        keyframes: [
                            { x: -16, y: 8 },
                            { x: 13, y: -9 },
                            { x: -9, y: 6 },
                            { x: 6, y: -3 },
                            { x: -3, y: 2 },
                            { x: 0, y: 0 },
                        ],
                        duration: 0.45,
                    },
                    "hit",
                )
                .to(q(".cam"), { scale: 1.16, duration: 0.05, ease: "power2.out" }, "hit")
                .to(q(".cam"), { scale: 1, duration: 0.7, ease: "expo.out" }, "hit+=0.05")
                .to(q(".crack"), { strokeDashoffset: 0, duration: 0.45, stagger: 0.04, ease: "power2.out" }, "hit")
                .fromTo(q(".shock"), { scale: 0.2, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 0.7, ease: "power2.out", immediateRender: false }, "hit")
                .to(q(".splat"), { scale: 1, duration: 0.25, stagger: 0.015, ease: "back.out(3)" }, "hit")
                // The planted blade glows white-hot, then cools to bare steel
                .set(q(".blade-heat"), { opacity: 1 }, "hit")
                .to(q(".blade-heat"), { opacity: 0, duration: 1.3, ease: "power1.in" }, "hit+=0.35")
                .to(q(".embers"), { opacity: 1, duration: 0.3 }, "hit+=0.1")
                .fromTo(
                    q(".sfx"),
                    { scale: 2.6, rotate: -26, opacity: 0 },
                    { scale: 1, rotate: -10, opacity: 1, duration: 0.22, ease: "power4.in", immediateRender: false },
                    "hit+=0.04",
                )
                .to(q(".sfx"), { keyframes: [{ x: -4 }, { x: 3 }, { x: 0 }], duration: 0.12 }, "hit+=0.26");

            q(".spark").forEach((el, i) => {
                const d = Number(el.getAttribute("data-d"));
                tl.fromTo(
                    el,
                    { x: 0, opacity: 1, scaleX: 1.8, transformOrigin: "0% 50%" },
                    { x: d, opacity: 0, scaleX: 0.3, duration: 0.45 + (i % 4) * 0.08, ease: "power2.out", immediateRender: false },
                    "hit",
                );
            });
            q(".dust").forEach((el, i) => {
                const side = Number(el.getAttribute("data-side"));
                tl.fromTo(
                    el,
                    { opacity: 0.32, scale: 0.2, x: 0, transformOrigin: "50% 100%" },
                    { opacity: 0, scaleX: 2.8, scaleY: 1.5, x: side * (50 + i * 12), duration: 0.9 + i * 0.05, ease: "power2.out", immediateRender: false },
                    "hit+=0.02",
                );
            });
            q(".debris").forEach((el, i) => {
                const dx = Number(el.getAttribute("data-dx"));
                const h = Number(el.getAttribute("data-h"));
                const t = 0.55 + (i % 3) * 0.1;
                tl.set(el, { opacity: 1 }, "hit")
                    .to(el, { x: dx, rotate: dx * 4, duration: t, ease: "none" }, "hit")
                    .to(el, { y: -h, duration: t / 2, ease: "power2.out" }, "hit")
                    .to(el, { y: 8, duration: t / 2, ease: "power2.in" }, `hit+=${t / 2}`)
                    .to(el, { opacity: 0, duration: 0.3 }, `hit+=${t + 0.2}`);
            });

            tl.to(q(".stamp"), { scale: 1, opacity: 1, duration: 0.22, ease: "power4.in" }, "hit+=0.5")
                // Paper burns away from the impact point
                .addLabel("burn", "hit+=1.25")
                .call(
                    () => {
                        const pt = svg.createSVGPoint();
                        pt.x = NINJA_IMPACT.x;
                        pt.y = NINJA_IMPACT.y;
                        const p = pt.matrixTransform(svg.getScreenCTM()!);
                        burn.cx = p.x;
                        burn.cy = p.y;
                        burn.max = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y)) + 80;
                        paintBurn();
                    },
                    [],
                    "burn",
                )
                .to(burn, { r: () => burn.max, duration: 1.1, ease: "power2.in", onUpdate: paintBurn }, "burn")
                .to(q(".skip"), { opacity: 0, duration: 0.2 }, "burn");

            const skip = (e: Event) => {
                if (e instanceof KeyboardEvent && ["Tab", "Shift", "Alt", "Control", "Meta"].includes(e.key)) return;
                finish();
            };
            window.addEventListener("keydown", skip);
            overlay.addEventListener("pointerdown", skip);
            return () => {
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
                <NinjaStage variant="intro" className="opacity-0" />
                <div className="flash pointer-events-none absolute inset-0 bg-white opacity-0" />
                <p className="skip pointer-events-none absolute bottom-6 right-6 font-mono text-[11px] uppercase tracking-[0.3em] text-black/40">
                    Click or press any key to skip
                </p>
            </div>
            <div ref={edge} className="intro-overlay pointer-events-none fixed inset-0 z-[101]" />
        </>
    );
}
