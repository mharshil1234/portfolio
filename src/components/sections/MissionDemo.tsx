import { FaCheck, FaGithub, FaStar } from "react-icons/fa";
import { gsap } from "@/lib/gsap";
import type { Project } from "@/data/content";

/* What each mission does, acted out in a small drawing. Drawn finished, so it reads without motion; `playDemo` builds
   the timeline that gets it there. The bottom right corner is left free for the seal. The names and numbers in them are made up for the picture. */

const PAPER = "#ece3cf";
const DIM = "rgba(236,227,207,0.55)";
const FAINT = "rgba(236,227,207,0.16)";
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

type DemoProps = { accent: string };

/** Cookoff: a solution is typed and submitted, the tests are judged one by one, and the verdict comes in. */
const CODE: { indent: number; words: [string, string?][] }[] = [
    { indent: 0, words: [["func", "k"], ["solve(n"], ["int)"], ["int"], ["{"]] },
    { indent: 1, words: [["if", "k"], ["n"], ["<"], ["2"], ["{"]] },
    { indent: 2, words: [["return", "k"], ["n"]] },
    { indent: 1, words: [["}"]] },
    { indent: 1, words: [["return", "k"], ["solve(n-1)"], ["+"], ["solve(n-2)"]] },
    { indent: 0, words: [["}"]] },
];
function Judge({ accent }: DemoProps) {
    return (
        <>
            <text x="26" y="36" fill={DIM} fontSize="12" style={MONO}>
                solution.go
            </text>
            <line x1="0" y1="52" x2="400" y2="52" stroke={FAINT} />
            {CODE.map((line, i) => (
                <text key={i} x={56 + line.indent * 20} y={80 + i * 22} fill={PAPER} fontSize="14" style={MONO} xmlSpace="preserve">
                    <tspan x="26" fill={FAINT}>
                        {i + 1}
                    </tspan>
                    {line.words.map(([word, kind], j) => (
                        <tspan key={j} className="d-word" x={j ? undefined : 56 + line.indent * 20} fill={kind ? accent : PAPER}>
                            {word}{" "}
                        </tspan>
                    ))}
                </text>
            ))}
            <g className="d-submit">
                <rect x="286" y="20" width="90" height="24" rx="4" fill={accent} />
                <text x="331" y="36.5" textAnchor="middle" fill="#14110f" fontSize="12" fontWeight="700">
                    Submit
                </text>
            </g>
            <text x="26" y="220" fill={DIM} fontSize="12" style={MONO}>
                Tests
            </text>
            {Array.from({ length: 8 }, (_, i) => (
                <g key={i} transform={`translate(${26 + i * 44} 232)`}>
                    <rect width="36" height="28" rx="4" fill="none" stroke={FAINT} strokeWidth="1.5" />
                    <g className="d-test">
                        <rect width="36" height="28" rx="4" fill="#34d399" />
                        <FaCheck x="12" y="8" size={12} color="#0b1a14" />
                    </g>
                </g>
            ))}
            <g className="d-verdict">
                <text x="26" y="312" fill="#34d399" fontSize="26" fontWeight="900">
                    Accepted
                </text>
            </g>
        </>
    );
}

/** CraveBuddy: a craving in plain words becomes dishes, and the friends in the room vote until one wins. */
const DISHES = [
    { name: "Chilli cheese fries", votes: 1 },
    { name: "Paneer tikka pizza", votes: 4 },
    { name: "Peri peri momos", votes: 2 },
];
const FRIENDS = ["#fb923c", "#a78bfa", "#34d399", "#f87171"];
function Cravings({ accent }: DemoProps) {
    return (
        <>
            <path d="M24 24 H376 V78 H60 L44 94 V78 H24 Z" fill="rgba(236,227,207,0.1)" />
            <text x="42" y="57" fill={PAPER} fontSize="17" fontWeight="600" xmlSpace="preserve">
                {["something", "spicy,", "cheesy", "and", "cheap"].map((w) => (
                    <tspan key={w} className="d-word">
                        {w}{" "}
                    </tspan>
                ))}
            </text>
            {DISHES.map((d, i) => {
                const wins = d.votes === FRIENDS.length;
                return (
                    <g key={d.name} transform={`translate(24 ${108 + i * 56})`}>
                        <g className="d-dish">
                            <rect width="352" height="46" rx="6" fill="rgba(236,227,207,0.07)" />
                            {wins && <rect className="d-win" width="352" height="46" rx="6" fill="none" stroke={accent} strokeWidth="2.5" />}
                            <text x="18" y="29" fill={PAPER} fontSize="16" fontWeight="700">
                                {d.name}
                            </text>
                            {FRIENDS.slice(0, d.votes).map((c, v) => (
                                <circle key={c} className="d-vote" data-order={v * 3 + i} cx={330 - v * 21} cy="23" r="11" fill={c} stroke="#171310" strokeWidth="2.5" />
                            ))}
                        </g>
                    </g>
                );
            })}
            <g className="d-verdict">
                <FaStar x="26" y="302" size={15} color={accent} />
                <text x="50" y="316" fill={accent} fontSize="17" fontWeight="800">
                    Tonight: Paneer tikka pizza
                </text>
            </g>
        </>
    );
}

/** VCAP: a team sets out along the course's stages, each lighting up as it is reached, through to the grade. */
const ROUTE = "M56 76 H300 Q344 76 344 120 V130 Q344 174 300 174 H100 Q56 174 56 218 V228 Q56 272 100 272 H256";
const STAGES = [
    [56, 76],
    [200, 76],
    [322, 174 - 8],
    [200, 174],
    [78, 174 + 8],
    [156, 272],
    [256, 272],
];
function Pipeline({ accent }: DemoProps) {
    return (
        <>
            <path d={ROUTE} fill="none" stroke={FAINT} strokeWidth="3" />
            <path className="d-route" d={ROUTE} pathLength="1" strokeDasharray="1 1" fill="none" stroke={accent} strokeWidth="3" />
            {STAGES.map(([x, y], i) => (
                <g key={i}>
                    <circle cx={x} cy={y} r="11" fill="#171310" stroke={FAINT} strokeWidth="3" />
                    <circle className="d-stage" cx={x} cy={y} r="11" fill={accent} />
                </g>
            ))}
            <text x="42" y="46" fill={PAPER} fontSize="17" fontWeight="800">
                Team formation
            </text>
            <text x="270" y="312" textAnchor="end" fill={PAPER} fontSize="17" fontWeight="800">
                Final grading
            </text>
            <g className="d-team" transform="translate(256 272)">
                {[
                    [-9, 5],
                    [9, 5],
                    [0, -9],
                ].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r="9" fill={PAPER} stroke="#171310" strokeWidth="2.5" />
                ))}
            </g>
        </>
    );
}

/** GitHub-Org-Tool: a crowd is invited in one go, then scored by rules that can be turned up and down. */
const MEMBERS = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.round(112 + Math.cos(a) * 74), y: Math.round(124 + Math.sin(a) * 74) };
});
const RULES = [
    { name: "Pull requests", at: 0.8 },
    { name: "Reviews", at: 0.55 },
    { name: "Issues", at: 0.3 },
];
const SCORES = [320, 236, 168];
function Org({ accent }: DemoProps) {
    return (
        <>
            <circle cx="112" cy="124" r="74" fill="none" stroke={FAINT} strokeWidth="2" strokeDasharray="4 6" />
            <circle cx="112" cy="124" r="36" fill={PAPER} />
            <FaGithub x="90" y="102" size={44} color="#171310" />
            {MEMBERS.map((m, i) => (
                <circle key={i} className="d-member" cx={m.x} cy={m.y} r="11" fill={i % 3 ? "#8d8371" : accent} stroke="#171310" strokeWidth="2.5" />
            ))}
            <text x="222" y="44" fill={DIM} fontSize="12" style={MONO}>
                Scoring rules
            </text>
            {RULES.map((r, i) => (
                <g key={r.name} transform={`translate(222 ${74 + i * 46})`}>
                    <text fill={PAPER} fontSize="14" fontWeight="600">
                        {r.name}
                    </text>
                    <line x1="0" y1="14" x2="150" y2="14" stroke={FAINT} strokeWidth="4" strokeLinecap="round" />
                    <circle className="d-knob" cx={r.at * 150} cy="14" r="7" fill={accent} />
                </g>
            ))}
            {SCORES.map((w, i) => (
                <g key={w} transform={`translate(26 ${238 + i * 32})`}>
                    <circle cx="9" cy="9" r="9" fill={i ? "#8d8371" : accent} />
                    <rect className="d-score" x="28" y="2" width={w} height="14" rx="3" fill={i ? "rgba(236,227,207,0.35)" : accent} />
                </g>
            ))}
        </>
    );
}

const DEMOS = { judge: Judge, cravings: Cravings, pipeline: Pipeline, org: Org };

export function MissionDemo({ project }: { project: Project }) {
    const Demo = DEMOS[project.demo];
    return (
        <svg viewBox="0 0 400 350" className="h-full w-full" aria-hidden>
            <Demo accent={project.accent} />
        </svg>
    );
}

/** The drawing in `el` playing from nothing to finished, one unit long. */
export function playDemo(kind: Project["demo"], el: Element) {
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    const pop = { scale: 0, transformOrigin: "50% 50%", ease: "back.out(2)" };
    /** One after another over [from, to], each taking `each`. */
    const spread = (sel: string, vars: gsap.TweenVars, from: number, to: number, each: number) => {
        const all = q(sel);
        const order = (n: Element, i: number) => Number((n as SVGElement).dataset.order ?? i);
        const last = Math.max(1, ...all.map(order));
        all.forEach((n, i) => tl.from(n, { ...vars, duration: each }, from + ((to - from - each) * order(n, i)) / last));
    };

    if (kind === "judge") {
        spread(".d-word", { opacity: 0 }, 0, 0.5, 0.01);
        tl.to(q(".d-submit"), { scale: 0.88, transformOrigin: "50% 50%", duration: 0.03, yoyo: true, repeat: 1 }, 0.52);
        spread(".d-test", pop, 0.6, 0.88, 0.07);
        tl.from(q(".d-verdict"), { opacity: 0, x: -24, duration: 0.1, ease: "power3.out" }, 0.9);
    } else if (kind === "cravings") {
        spread(".d-word", { opacity: 0 }, 0, 0.2, 0.02);
        spread(".d-dish", { opacity: 0, y: 34, ease: "power2.out" }, 0.22, 0.48, 0.14);
        spread(".d-vote", pop, 0.48, 0.86, 0.07);
        tl.from(q(".d-win"), { opacity: 0, duration: 0.06 }, 0.86).from(q(".d-verdict"), { opacity: 0, y: 14, duration: 0.1, ease: "power2.out" }, 0.9);
    } else if (kind === "pipeline") {
        const route = el.querySelector<SVGPathElement>(".d-route")!;
        const team = el.querySelector(".d-team")!;
        const length = route.getTotalLength();
        // how far along the route each stage is: where the route comes closest to it
        const at = STAGES.map(([x, y]) => {
            const far = (t: number) => {
                const p = route.getPointAtLength(t * length);
                return Math.hypot(p.x - x, p.y - y);
            };
            return Array.from({ length: 101 }, (_, i) => i / 100).reduce((best, t) => (far(t) < far(best) ? t : best), 0);
        });
        const walk = { t: 0 };
        const place = () => {
            const p = route.getPointAtLength(walk.t * length);
            team.setAttribute("transform", `translate(${p.x} ${p.y})`);
        };
        tl.fromTo(walk, { t: 0 }, { t: 1, duration: 0.86, onUpdate: place }, 0.08).fromTo(route, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.86 }, 0.08);
        q(".d-stage").forEach((n, i) => tl.from(n, { ...pop, duration: 0.06 }, 0.06 + at[i] * 0.86));
        place();
    } else {
        // from all over the drawing onto the ring
        q(".d-member").forEach((n, i) => tl.from(n, { x: ((i * 137) % 340) - 100, y: ((i * 89) % 300) - 60, opacity: 0, duration: 0.26, ease: "power3.inOut" }, i * 0.02));
        q(".d-knob").forEach((n, i) => tl.from(n, { attr: { cx: 0 }, duration: 0.16, ease: "power2.inOut" }, 0.5 + i * 0.07));
        spread(".d-score", { scaleX: 0, transformOrigin: "0% 50%", ease: "power2.out" }, 0.62, 1, 0.22);
    }
    return tl;
}
