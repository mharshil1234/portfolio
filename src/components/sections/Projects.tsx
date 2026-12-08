"use client";

import { useRef } from "react";
import { FaArrowRight, FaCheck, FaExternalLinkAlt, FaGithub, FaHourglassHalf, FaLock } from "react-icons/fa";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { chapterFor, projects, socials, type Project } from "@/data/content";
import { Magnetic } from "@/components/ui/motion";
import { Hanko, SectionHeader } from "@/components/ui/ninja";
import { Narration } from "@/components/story/Narration";
import { MiniNinja, RooftopScene } from "@/components/story/scenes";

const github = socials.find((s) => s.label === "GitHub")!.href;

/** A horizontal makimono scroll: wooden rods at each end, rice paper between. */
function MissionScroll({ project, index }: { project: Project; index: number }) {
    const privateRepo = project.links.length === 0;

    return (
        <article className="project-card relative flex w-full shrink-0 md:min-h-[min(58vh,28rem)] md:w-[min(44rem,72vw)]">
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

            // Desktop: pin the section and scroll the scrolls horizontally. In story mode the pin then holds a
            // little longer while the riding ninja walks off the end of the last mission (see `walkDistance`).
            mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
                const el = track.current!;
                const distance = () => el.scrollWidth - window.innerWidth;

                const jumper = root.current!.querySelector<HTMLElement>(".mission-jumper");
                const body = jumper?.querySelector<HTMLElement>(".jumper-body");
                const cards = gsap.utils.toArray<HTMLElement>(".project-card");
                const story = () => !!jumper && !!jumper.offsetParent && cards.length > 0;
                /** How far past the last rod the ninja lands when it drops onto the roof. */
                const DROP = 150;
                /** Phase 2 length: from the ninja's spot to the end of the last mission (where the cards stop), then the drop. */
                const walkDistance = () => {
                    if (!story()) return 0;
                    const last = cards[cards.length - 1];
                    const lastRightAtEnd = last.offsetLeft + last.offsetWidth - distance();
                    return Math.max(0, lastRightAtEnd - jumper!.offsetLeft) + DROP + 60;
                };

                const pin = ScrollTrigger.create({
                    trigger: root.current,
                    start: "top top",
                    end: () => `+=${distance() + walkDistance()}`,
                    pin: true,
                    invalidateOnRefresh: true,
                    onUpdate: () => placeJumper(),
                });

                // Phase 1: the missions slide sideways
                const tween = gsap.to(el, {
                    x: () => -distance(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: root.current,
                        start: "top top",
                        end: () => `+=${distance()}`,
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
                    scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
                })
                    .to(".roof-far", { x: () => -distance() * 0.2 }, 0)
                    .to(".roof-near", { x: () => -distance() * 0.75 }, 0);

                // Phase 2 (story mode): once the missions stop, the rest of the pin walks the ninja forward
                const walkDx = () => gsap.utils.clamp(0, walkDistance(), pin.scroll() - pin.start - distance());

                // The ninja rides the missions: fixed on screen while they slide, standing on whichever scroll is
                // underneath and flipping across each gap. It starts on the near rooftop and leaps up onto the first one,
                // then in phase 2 walks to the end of the last one and drops down onto the near rooftop.
                let idle: number | undefined;
                const placeJumper = () => {
                    if (!jumper || !body || !story()) return;
                    const sec = root.current!.getBoundingClientRect();
                    const dx = walkDx();
                    const X = jumper.offsetLeft + dx;
                    // top edge of the near roof (RooftopScene: a 16vh band whose roofline is a quarter of the way down)
                    const roof = sec.height - window.innerHeight * 0.12;
                    const surfaces = [
                        { l: -Infinity, r: 0, y: roof },
                        // stand only on paper that is showing: between the scroll's two rods (they slide apart as it unrolls)
                        ...cards.map((c) => {
                            const top = c.getBoundingClientRect().top - sec.top;
                            const l = c.querySelector(".rod-l")!.getBoundingClientRect().left - sec.left;
                            const r = c.querySelector(".rod-r")!.getBoundingClientRect().right - sec.left;
                            return { l, r, y: top };
                        }),
                        { l: 0, r: Infinity, y: roof },
                    ];
                    surfaces[0].r = surfaces[1].l;
                    surfaces[surfaces.length - 1].l = surfaces[surfaces.length - 2].r;

                    let y = roof;
                    let spin = 0;
                    let airborne = false;
                    for (let k = 0; k < surfaces.length - 1; k++) {
                        const from = surfaces[k];
                        const to = surfaces[k + 1];
                        const first = k === 0;
                        const drop = k === surfaces.length - 2;
                        // take off a little before the edge, land a little past the next one
                        // (it leaps up from the same roof it drops back down to at the end)
                        // (a short run-up: the narrator box covers the ninja's spot when the section pins)
                        const a = from.r - (first ? 80 : 34);
                        const b = to.l + (drop ? DROP : 34);
                        if (X >= a && X <= b) {
                            const t = (X - a) / (b - a);
                            const height = first || drop ? 45 : 75;
                            y = from.y + (to.y - from.y) * t - height * 4 * t * (1 - t);
                            spin = first || drop ? 0 : t * 360;
                            airborne = true;
                            break;
                        }
                        if (X > to.l && X < to.r) y = to.y;
                    }

                    jumper.style.transform = `translate(calc(-50% + ${dx}px), ${y}px)`;
                    body.style.transform = `rotate(${spin}deg)`;
                    // run while the page is moving, facing the way it scrolls
                    const ninja = body.firstElementChild as HTMLElement | null;
                    if (ninja && Math.abs(pin.getVelocity()) > 30) {
                        ninja.style.transform = `scaleX(${pin.direction < 0 ? -1 : 1})`;
                        if (!airborne) {
                            ninja.classList.add("is-running");
                            clearTimeout(idle);
                            idle = window.setTimeout(() => ninja.classList.remove("is-running"), 160);
                        }
                    }
                    if (ninja && airborne) ninja.classList.remove("is-running");
                };
                // The skyline updates after the cards, so the ninja never lags them by a frame. (Not on `tween`'s
                // onUpdate: it is the cards' containerAnimation and ScrollTrigger needs that slot.)
                skyline.eventCallback("onUpdate", placeJumper);
                ScrollTrigger.addEventListener("refresh", placeJumper);
                placeJumper();

                gsap.to(".projects-bar", {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${distance()}`, scrub: true },
                });

                return () => {
                    ScrollTrigger.removeEventListener("refresh", placeJumper);
                    clearTimeout(idle);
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
            <div className="mission-jumper story-only pointer-events-none absolute left-[30vw] top-0 z-20 hidden md:block" aria-hidden>
                <div className="-translate-y-full">
                    <div className="jumper-body origin-[50%_60%]">
                        <div className="mini-ninja">
                            <MiniNinja width={50} />
                        </div>
                    </div>
                </div>
            </div>
            <div ref={track} className="relative z-30 flex flex-col gap-12 px-6 md:flex-row md:items-stretch md:gap-12 md:pl-[8vw] md:pr-[8vw]">
                {/* Intro panel (the track sits above the riding ninja, so at first it waits on the roof behind the narrator box) */}
                <div className="flex shrink-0 flex-col justify-center md:w-[min(30rem,48vw)]">
                    <SectionHeader number="04" label="Missions" title="Completed missions." accent="#fbbf24" />
                    <p className="mt-6 max-w-sm text-white/60">
                        Things I&apos;ve built and shipped, from contest infrastructure to real-time social apps.
                    </p>
                    <p className="mt-3 hidden items-center gap-1.5 text-sm text-white/40 md:flex">
                        Keep scrolling <FaArrowRight size={11} />
                    </p>
                    <Narration text={chapterFor("projects").narration} className="mt-8" tilt={-1.2} />
                </div>

                {projects.map((p, i) => (
                    <MissionScroll key={p.name} project={p} index={i} />
                ))}

                {/* Outro panel */}
                <div className="flex shrink-0 flex-col items-center justify-center gap-6 text-center md:w-[min(26rem,35vw)]">
                    <p className="text-3xl font-black tracking-tight sm:text-4xl">More missions on GitHub.</p>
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
