"use client";

import { useRef } from "react";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { profile } from "@/data/content";
import { useIntroDone } from "@/lib/intro";
import { useStoryMode } from "@/lib/story";
import { RevealHeading } from "@/components/ui/motion";
import { HeroNinja } from "@/components/ninja/HeroNinja";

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
                // Scroll away: the content drifts back, flat, and fades
                const tl = gsap.timeline({
                    scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
                });
                // (the perspective is set, not tweened: growing it from nothing crushes the name in the first few pixels)
                gsap.set(".hero-content", { transformPerspective: 1000, transformOrigin: "50% 60%" });
                tl.to(".hero-content", { z: -260, ease: "none", duration: 1 }, 0).to(".hero-content", { opacity: 0, ease: "none", duration: 0.6 }, 0.1);
                // the ninja sinks and grows (in story mode it leaps off instead: see NinjaLeap)
                if (!story) tl.to(".hero-ninja", { scale: 1.12, opacity: 0.25, transformOrigin: "50% 100%", ease: "none", duration: 1 }, 0);
            });
            return () => mm.revert();
        },
        { scope: root, dependencies: [story], revertOnUpdate: true },
    );

    const goTo = (id: string) => {
        const el = document.getElementById(id);
        if (el) lenis?.scrollTo(el, { duration: 1.4 });
    };

    return (
        <section id="hero" ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden">
            {/* The same scene and shot as the end of the intro, so the paper burns away onto this exact ninja */}
            <div className="hero-ninja absolute inset-0 opacity-35 will-change-transform md:opacity-100">
                <HeroNinja />
            </div>

            <div className="hero-content pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-24 sm:pb-28">
                <p className="hero-fade mb-3 font-mono text-sm uppercase tracking-[0.12em] text-white/60 sm:tracking-[0.3em]">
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
                        <button
                            onClick={() => goTo("projects")}
                            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-105"
                        >
                            See my work
                        </button>
                        <button
                            onClick={() => goTo("contact")}
                            className="rounded-full border border-white/25 px-6 py-3 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-white/10"
                        >
                            Say hello
                        </button>
                        <a
                            href={profile.resume}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-3 text-sm font-semibold text-black transition-transform hover:scale-105"
                        >
                            Resume
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
