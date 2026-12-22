"use client";

import { useRef } from "react";
import { FaArrowRight, FaCheck, FaExternalLinkAlt, FaGithub, FaHourglassHalf, FaLock } from "react-icons/fa";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { projects, socials, type Project } from "@/data/content";
import { Magnetic } from "@/components/ui/motion";
import { Hanko, SectionHeader } from "@/components/ui/ninja";
import { stops } from "@/components/ninja/stops";
import { drawNinja, ninjaAtRest } from "@/components/story/ninja3d";
import { RooftopScene } from "@/components/story/scenes";
import { beginFrame, whileOnScreen } from "@/components/story/stage";

const github = socials.find((s) => s.label === "GitHub")!.href;

/** A horizontal makimono scroll: wooden rods at each end, rice paper between. */
function MissionScroll({ project, index }: { project: Project; index: number }) {
    const privateRepo = project.links.length === 0;

    return (
        <article className="project-card relative flex w-full shrink-0 md:min-h-[min(58vh,28rem)] md:w-[min(44rem,72vw)]">
            <div className="mission-3d relative flex w-full">
            <div className="rod-l rod absolute -bottom-3 -top-3 left-0 z-10 w-4 rounded-full" />
            <div className="rod-r rod absolute -bottom-3 -top-3 right-0 z-10 w-4 rounded-full" />

            <div className="paper-body paper relative mx-3 flex flex-1 flex-col overflow-hidden px-8 py-8 text-ink sm:px-10 sm:py-10">
                {/* Mission number in brush ink */}
                <span className="pointer-events-none absolute -right-2 -top-6 select-none text-[9rem] font-black leading-none text-ink/[0.06]">
                    {index + 1}
                </span>

                <p className="relative flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.25em] text-ink/60">
                    <span className="flex items-center gap-3 whitespace-nowrap">
                        <span className="h-2.5 w-2.5 rotate-45" style={{ background: project.accent }} />
                        Mission {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="hidden h-px w-6 bg-current opacity-40 lg:block" />
                    <span className="basis-full lg:basis-auto">{project.subtitle}</span>
                </p>
                <h3 className="relative mt-3 text-4xl font-black tracking-tight sm:text-6xl">{project.name}</h3>
                <p className="relative mt-5 max-w-xl text-base leading-relaxed text-ink/75 sm:text-lg">{project.description}</p>

                <ul className="relative mt-7 flex flex-wrap gap-2">
                    {project.tech.map((t) => (
                        <li key={t} className="rounded-sm border border-ink/20 bg-ink/[0.04] px-2.5 py-1 text-xs font-medium text-ink/80">
                            {t}
                        </li>
                    ))}
                </ul>

                <div className="relative mt-auto flex items-end justify-between gap-4 pt-8">
                    <div className="flex flex-wrap gap-3">
                        {privateRepo && (
                            <span className="inline-flex items-center gap-2 rounded-sm border border-ink/20 px-4 py-2 text-sm text-ink/55">
                                <FaLock size={12} /> Private repo
                            </span>
                        )}
                        {project.links.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={link.label === "Live" ? `${project.name} live site` : `${project.name} ${link.label} on GitHub`}
                                className="inline-flex items-center gap-2 rounded-sm border border-ink/30 px-4 py-2 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper"
                            >
                                {link.label === "Live" ? <FaExternalLinkAlt size={12} /> : <FaGithub size={14} />}
                                {link.label}
                            </a>
                        ))}
                    </div>
                    <div className="mission-seal flex flex-col items-center gap-1.5">
                        <Hanko size={58} rotate={index % 2 ? 7 : -7}>
                            {project.inProgress ? <FaHourglassHalf size={22} /> : <FaCheck size={24} />}
                        </Hanko>
                        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-seal/80">
                            {project.inProgress ? "In progress" : "Complete"}
                        </span>
                    </div>
                </div>
            </div>
            </div>
        </article>
    );
}

export function Projects() {
    const root = useRef<HTMLElement>(null);
    const track = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();

            /** Unroll: paper opens from the centre while the two rods slide apart; then the seal stamps. */
            const unroll = (card: HTMLElement, scrollTrigger: ScrollTrigger.Vars, scrub: boolean) => {
                const half = () => card.offsetWidth / 2 - 8;
                const tl = gsap.timeline({ scrollTrigger: { ...scrollTrigger, scrub: scrub ? true : undefined } });
                tl.fromTo(card.querySelector(".paper-body"), { clipPath: "inset(0% 50% 0% 50%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out" }, 0)
                    .fromTo(card.querySelector(".rod-l"), { x: half }, { x: 0, ease: "power2.out" }, 0)
                    .fromTo(card.querySelector(".rod-r"), { x: () => -half() }, { x: 0, ease: "power2.out" }, 0)
                    .fromTo(
                        card.querySelector(".mission-seal"),
                        { scale: 2.4, opacity: 0, rotate: -20 },
                        { scale: 1, opacity: 1, rotate: 0, ease: "power4.in", duration: 0.25 },
                        scrub ? 0.85 : ">-0.1",
                    );
                if (!scrub) tl.duration(1.2);
                return tl;
            };

            // Desktop: pin the section and scroll the scrolls horizontally. In story mode the pin has four stages
            // (lengths in px of scroll), with a ninja riding the missions:
            //   1. LEAP   the missions wait while the ninja leaps from the ground up onto the first one
            //   2. SLIDE  the missions slide sideways under it (it stays put on screen, flipping across each gap)
            //   3. WALK   the missions have stopped; it walks on to the end of the last one
            //   4. DROP   it jumps back down to the ground, then the section moves on
            // Outside story mode only SLIDE remains.
            mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
                const el = track.current!;
                const distance = () => el.scrollWidth - window.innerWidth;

                const jumper = root.current!.querySelector<HTMLCanvasElement>(".mission-jumper");
                const cards = gsap.utils.toArray<HTMLElement>(".project-card");
                const story = () => !!jumper && jumper.clientWidth > 0 && cards.length > 0;

                /** Horizontal reach of the leap up and the drop down. */
                const JUMP = 300;
                /** The jumps across the gaps between missions: take off this far before the edge, and land as far past the next. */
                const GAP_REACH = 200;
                /** Scroll spent on the leap and on the drop. */
                const AIR = () => (story() ? 520 : 0);
                /** The ninja's spot on screen while the missions slide: a little way onto the first one. */
                const rideX = () => cards[0].offsetLeft + 110;
                /** Where it stops walking: just short of the last mission's right edge once the missions have stopped. */
                const walkEndX = () => {
                    const last = cards[cards.length - 1];
                    return last.offsetLeft + last.offsetWidth - distance() - 50;
                };
                const WALK = () => (story() ? Math.max(0, walkEndX() - rideX()) : 0);

                // The pin can update while it is still being created (the page loaded scrolled past it), before
                // `pin` and `placeJumper` exist: only place the ninja once everything is set up.
                let ready = false;
                const pin = ScrollTrigger.create({
                    trigger: root.current,
                    start: "top top",
                    end: () => `+=${AIR() + distance() + WALK() + AIR()}`,
                    pin: true,
                    invalidateOnRefresh: true,
                    onUpdate: () => ready && placeJumper(),
                });
                // SLIDE, as absolute scroll positions measured from the pin (it is refreshed first)
                const slideStart = () => pin.start + AIR();
                const slideEnd = () => pin.start + AIR() + distance();

                const tween = gsap.to(el, {
                    x: () => -distance(),
                    ease: "none",
                    scrollTrigger: {
                        start: slideStart,
                        end: slideEnd,
                        // Locked to the scroll position (Lenis already smooths it). A lagging scrub would still be
                        // catching up sideways when the pin releases, so the last panel would scroll away unseen.
                        scrub: true,
                        invalidateOnRefresh: true,
                    },
                });

                gsap.utils.toArray<HTMLElement>(".project-card").forEach((card) =>
                    unroll(card, { trigger: card, containerAnimation: tween, start: "left 92%", end: "left 45%" }, true),
                );

                // Story mode: the skyline scrolls by at two depths, in step with the missions
                const skyline = gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: { start: slideStart, end: slideEnd, scrub: true, invalidateOnRefresh: true },
                })
                    .to(".roof-far", { x: () => -distance() * 0.2 }, 0)
                    .to(".roof-near", { x: () => -distance() * 0.75 }, 0);

                /** The missions stand in a curve around the viewer: flat in the middle, turning in and away to the sides. */
                const inner = cards.map((c) => c.querySelector<HTMLElement>(".mission-3d")!);
                const curve = () => {
                    cards.forEach((c, i) => {
                        const r = c.getBoundingClientRect();
                        const off = (r.left + r.width / 2) / window.innerWidth - 0.5;
                        const d = Math.sign(off) * Math.min(0.9, Math.max(0, Math.abs(off) - 0.14));
                        inner[i].style.transform = `perspective(1300px) translateZ(${-Math.abs(d) * 520}px) rotateY(${-d * 78}deg)`;
                    });
                };

                // The ninja, eased toward whatever the scroll asks of it
                const nj = { ...ninjaAtRest(), size: 62, yaw: 72, wind: 0, run: 0, stride: 0, flip: 0 };
                const want = { run: 0, leap: 0, yaw: 72 };
                let moved = 0;
                const placeJumper = () => {
                    curve();
                    if (!jumper || !story()) return;
                    const sec = root.current!.getBoundingClientRect();
                    // the ground: the pale line the near houses stand on (RooftopScene: a 16vh band, line a quarter
                    // of the way down); +4 so the feet, not the bottom of the drawing, touch it
                    const ground = sec.height - window.innerHeight * 0.12;
                    // stand only on paper that is showing: between the scroll's two rods (they slide apart as it unrolls)
                    const surfaces = cards.map((c) => ({
                        l: c.querySelector(".rod-l")!.getBoundingClientRect().left - sec.left,
                        r: c.querySelector(".rod-r")!.getBoundingClientRect().right - sec.left,
                        y: c.querySelector(".paper-body")!.getBoundingClientRect().top - sec.top,
                    }));
                    const air = AIR();
                    const walk = WALK();
                    const p = pin.scroll() - pin.start;
                    const ride = rideX();
                    /** A jump from (x0, y0) to (x1, y1) peaking `h` above the higher end, at t in 0..1. */
                    const arc = (t: number, x0: number, y0: number, x1: number, y1: number, h: number) => ({
                        x: x0 + (x1 - x0) * t,
                        y: y0 + (y1 - y0) * t - (h + Math.abs(y1 - y0) * 0.25) * 4 * t * (1 - t),
                    });

                    let x = ride;
                    let y = surfaces[0].y;
                    let spin = 0;
                    let airborne = false;
                    if (p < air) {
                        // 1. LEAP: a long run-up-free spring from the ground onto the first mission (which waits)
                        const t = gsap.utils.clamp(0, 1, p / air);
                        ({ x, y } = arc(t, ride - JUMP, ground, ride, surfaces[0].y, 110));
                        spin = t * 360;
                        airborne = t > 0 && t < 1;
                    } else if (p < air + distance()) {
                        // 2. SLIDE: fixed on screen, standing on whichever mission is underneath, flipping across gaps
                        for (let k = 0; k < surfaces.length; k++) {
                            const to = surfaces[k + 1];
                            if (ride >= surfaces[k].l && ride <= surfaces[k].r) y = surfaces[k].y;
                            if (!to) break;
                            // a long leap centred on the gap: off well before the edge, landing as far onto the next
                            // mission (onto the last one, shortened if needed to land before the missions stop, where
                            // its edge ends up just behind the ninja)
                            const lastEdge = cards[cards.length - 1].offsetLeft - distance();
                            const reach = k + 1 === surfaces.length - 1 ? Math.min(GAP_REACH, Math.max(34, ride - lastEdge - 12)) : GAP_REACH;
                            const a = surfaces[k].r - reach;
                            const b = to.l + reach;
                            if (ride >= a && ride <= b) {
                                const t = (ride - a) / (b - a);
                                y = arc(t, a, surfaces[k].y, b, to.y, 120).y;
                                spin = t * 360;
                                airborne = true;
                                break;
                            }
                        }
                    } else if (p < air + distance() + walk) {
                        // 3. WALK: the missions have stopped; on along the last one
                        x = ride + (p - air - distance());
                        y = surfaces[surfaces.length - 1].y;
                    } else {
                        // 4. DROP: off the end and down to the ground (the missions wait)
                        const t = gsap.utils.clamp(0, 1, (p - air - distance() - walk) / (air || 1));
                        const from = ride + walk;
                        ({ x, y } = arc(t, from, surfaces[surfaces.length - 1].y, from + JUMP, ground, 70));
                        spin = t * 360;
                        airborne = t > 0 && t < 1;
                    }

                    nj.x = x - sec.width / 2;
                    nj.y = y - sec.height / 2;
                    nj.flip = spin;
                    nj.stride = p / 34;
                    want.leap = airborne ? 1 : 0;
                    // run while the page is moving, facing the way it scrolls
                    if (Math.abs(pin.getVelocity()) > 30) {
                        want.yaw = pin.direction < 0 ? -72 : 72;
                        moved = performance.now();
                    }
                };
                const stop = jumper
                    ? whileOnScreen(root.current!, (time) => {
                          if (!story()) return;
                          want.run = !want.leap && performance.now() - moved < 160 ? 1 : 0;
                          nj.run += (want.run - nj.run) * 0.25;
                          nj.leap += (want.leap - nj.leap) * 0.3;
                          nj.yaw += (want.yaw - nj.yaw) * 0.15;
                          const { ctx } = beginFrame(jumper);
                          Object.assign(stops.missions, { x: nj.x, y: nj.y, size: nj.size, yaw: nj.yaw });
                          if (!stops.missions.away) drawNinja(ctx, nj, time);
                      })
                    : () => {};
                // The skyline updates after the cards, so the ninja never lags them by a frame. (Not on `tween`'s
                // onUpdate: it is the cards' containerAnimation and ScrollTrigger needs that slot.)
                skyline.eventCallback("onUpdate", placeJumper);
                ScrollTrigger.addEventListener("refresh", placeJumper);
                ready = true;
                placeJumper();

                gsap.to(".projects-bar", {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: { start: slideStart, end: slideEnd, scrub: true, invalidateOnRefresh: true },
                });

                return () => {
                    ScrollTrigger.removeEventListener("refresh", placeJumper);
                    stop();
                    inner.forEach((el) => el.style.removeProperty("transform"));
                };
            });

            // Mobile: each scroll unrolls once as it enters.
            mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
                gsap.utils.toArray<HTMLElement>(".project-card").forEach((card) => unroll(card, { trigger: card, start: "top 85%" }, false));
            });

            return () => mm.revert();
        },
        { scope: root },
    );

    return (
        <section id="projects" ref={root} className="relative z-10 overflow-hidden py-24 md:flex md:h-screen md:items-center md:py-0">
            <RooftopScene />
            {/* Story mode: the ninja that rides the missions (positioned by the scroll timeline above) */}
            <canvas className="mission-jumper story-only pointer-events-none absolute inset-0 z-40 hidden h-full w-full md:block" aria-hidden />
            <div ref={track} className="relative flex flex-col gap-12 px-6 md:flex-row md:items-stretch md:gap-12 md:pl-[8vw] md:pr-[8vw]">
                {/* Intro panel */}
                <div className="flex shrink-0 flex-col justify-center md:w-[min(30rem,48vw)]">
                    <SectionHeader number="04" label="Missions" title="Completed missions." accent="#fbbf24" />
                    <p className="mt-6 max-w-sm text-white/60">
                        Things I&apos;ve built and shipped, from contest infrastructure to real-time social apps.
                    </p>
                    <p className="mt-3 hidden items-center gap-1.5 text-sm text-white/40 md:flex">
                        Keep scrolling <FaArrowRight size={11} />
                    </p>
                </div>

                {projects.map((p, i) => (
                    <MissionScroll key={p.name} project={p} index={i} />
                ))}

                {/* Outro panel */}
                <div className="flex shrink-0 flex-col items-center justify-center gap-6 text-center md:w-[min(26rem,35vw)]">
                    {/* the shadow keeps it readable where it crosses the moon in story mode */}
                    <p className="text-3xl font-black tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.85),0_0_3px_rgba(0,0,0,0.6)] sm:text-4xl">More missions on GitHub.</p>
                    <Magnetic>
                        <a
                            href={github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex h-40 w-40 flex-col items-center justify-center gap-2 rounded-full bg-white text-black transition-transform hover:scale-105"
                        >
                            <FaGithub size={28} />
                            <span className="flex items-center gap-1 text-sm font-bold">
                                My GitHub <FaArrowRight className="transition-transform group-hover:translate-x-1" />
                            </span>
                        </a>
                    </Magnetic>
                </div>
            </div>

            <div className="classic-only absolute inset-x-[8vw] bottom-10 hidden h-px bg-white/10 md:block">
                <div className="projects-bar h-full origin-left scale-x-0 bg-gradient-to-r from-red-500 via-orange-400 to-amber-300" />
            </div>
        </section>
    );
}
