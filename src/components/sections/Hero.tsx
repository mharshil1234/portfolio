"use client";

import { useRef } from "react";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { profile } from "@/data/content";
import { useIntroDone } from "@/lib/intro";
import { useStoryMode } from "@/lib/story";
import { CAMERA_EASE } from "@/lib/camera";
import { Magnetic, RevealHeading } from "@/components/ui/motion";
import { NinjaStage } from "@/components/ninja/NinjaStage";

export function Hero() {
    const root = useRef<HTMLElement>(null);
    const lenis = useLenis();
    const introDone = useIntroDone();
    const story = useStoryMode();

    // Supporting copy fades in once the intro has burned away
    useGSAP(
        () => {
            if (!introDone) {
                gsap.set(".hero-fade", { opacity: 0, y: 24 });
                return;
            }
            gsap.fromTo(".hero-fade", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.1, delay: 0.5 });
        },
        { scope: root, dependencies: [introDone], revertOnUpdate: true },
    );

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add("(prefers-reduced-motion: no-preference)", () => {
                // Scroll away: the content tips back into the distance
                const tl = gsap.timeline({
                    scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
                });
                tl.to(".hero-content", { yPercent: -30, z: -700, rotationX: 48, transformPerspective: 1000, transformOrigin: "50% 100%", opacity: 0, ease: "none", duration: 1 }, 0);
                if (!story) {
                    // the ninja sinks and grows
                    tl.to(".hero-ninja", { scale: 1.12, opacity: 0.25, transformOrigin: "50% 100%", ease: "none", duration: 1 }, 0);
                    return;
                }
                // Story mode, the opening shot in reverse of the finale: the camera pulls back and rises, so the
                // kneeling ninja shrinks to a speck on the horizon (where Chapter I finds them meditating). The
                // blade stays white-hot through the pull-back and only cools to steel as the next chapter arrives.
                const stage = root.current!.querySelector<HTMLElement>(".hero-ninja .stage");
                const focus = root.current!.querySelector(".hero-ninja .blade");
                if (stage && focus) {
                    const s = stage.getBoundingClientRect();
                    const f = focus.getBoundingClientRect();
                    const ox = ((f.left + f.width / 2 - s.left) / s.width) * 100;
                    const oy = ((f.bottom - s.top) / s.height) * 100;
                    tl.to(stage, { scale: 0.18, yPercent: -18, transformOrigin: `${ox}% ${oy}%`, ease: CAMERA_EASE, duration: 1 }, 0)
                        .to(".hero-ninja", { opacity: 0, ease: "power2.in", duration: 0.35 }, 0.65);
                }
                tl.to(".hero-ninja .blade-heat", { opacity: 0, ease: "power1.in", duration: 0.3 }, 0.55);
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    // The name leans toward the pointer in 3D, the ninja behind it drifting the other way
    useGSAP(
        () => {
            if (!introDone) return;
            const mm = gsap.matchMedia();
            mm.add("(hover: hover) and (prefers-reduced-motion: no-preference)", () => {
                const el = root.current!;
                gsap.set(".hero-tilt", { transformPerspective: 1100, transformOrigin: "30% 60%" });
                const ry = gsap.quickTo(".hero-tilt", "rotationY", { duration: 1, ease: "power3.out" });
                const rx = gsap.quickTo(".hero-tilt", "rotationX", { duration: 1, ease: "power3.out" });
                const nx = gsap.quickTo(".hero-ninja", "x", { duration: 1.2, ease: "power3.out" });
                const move = (e: PointerEvent) => {
                    const px = e.clientX / window.innerWidth - 0.5;
                    ry(px * 16);
                    rx(-(e.clientY / window.innerHeight - 0.5) * 10);
                    nx(-px * 36);
                };
                const leave = () => {
                    ry(0);
                    rx(0);
                    nx(0);
                };
                el.addEventListener("pointermove", move);
                el.addEventListener("pointerleave", leave);
                return () => {
                    el.removeEventListener("pointermove", move);
                    el.removeEventListener("pointerleave", leave);
                };
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [introDone], revertOnUpdate: true },
    );

    const goTo = (id: string) => {
        const el = document.getElementById(id);
        if (el) lenis?.scrollTo(el, { duration: 1.4 });
    };

    return (
        <section id="hero" ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden">
            {/* Same stage + position as the intro, so the paper burns away onto this exact ninja */}
            <div className="hero-ninja absolute inset-0 opacity-35 will-change-transform md:opacity-100">
                <NinjaStage variant="hero" />
            </div>

            <div className="hero-content pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-24 sm:pb-28">
                <div className="hero-tilt">
                <p className="hero-fade mb-3 font-mono text-sm uppercase tracking-[0.3em] text-white/60">
                    {profile.role}
                </p>
                <RevealHeading
                    as="h1"
                    onLoad
                    play={introDone}
                    delay={0.2}
                    text={profile.firstName}
                    className="solid-type text-[14.5vw] font-black leading-[0.85] tracking-[-0.05em] sm:text-[14vw] lg:text-[11rem]"
                />
                <RevealHeading
                    as="p"
                    onLoad
                    play={introDone}
                    delay={0.35}
                    text={profile.lastName}
                    className="text-stroke text-[14.5vw] font-black leading-[0.85] tracking-[-0.05em] sm:text-[14vw] lg:text-[11rem]"
                />
                <div className="mt-8 flex flex-col items-start gap-6">
                    <p className="hero-fade max-w-md text-base leading-relaxed text-white/70 sm:text-lg">{profile.tagline}</p>
                    <div className="hero-fade pointer-events-auto flex flex-wrap gap-3">
                        <Magnetic>
                            <button
                                onClick={() => goTo("projects")}
                                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-105"
                            >
                                See my work
                            </button>
                        </Magnetic>
                        <Magnetic>
                            <button
                                onClick={() => goTo("contact")}
                                className="rounded-full border border-white/25 px-6 py-3 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-white/10"
                            >
                                Say hello
                            </button>
                        </Magnetic>
                        <Magnetic>
                            <a
                                href={profile.resume}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-105"
                            >
                                Resume
                            </a>
                        </Magnetic>
                    </div>
                </div>
                </div>
            </div>
        </section>
    );
}
