import { clubs, clubStart } from "@/data/content";

/* The journey as a git history: the oldest entry is main, the later ones are branches off it that are still open. */
const NEWEST = clubStart(clubs[0]);
const ROOT = clubStart(clubs[clubs.length - 1]);
/** A little of the present is drawn too, so the newest branch has some length. */
const SPAN = NEWEST - ROOT + 2;

/** Where a month sits along the graph, in percent from the left (the oldest). */
export const graphX = (month: number) => 1 + ((month - ROOT) / SPAN) * 99;

const HEIGHT = 92;
/** Main runs in the middle, the branches take turns above and below, so no two lines cross. */
const laneY = (i: number) => (i === clubs.length - 1 ? 46 : i % 2 ? 76 : 16);

export function GitGraph({ className = "" }: { className?: string }) {
    const main = clubs.length - 1;
    return (
        <div className={`relative ${className}`} style={{ height: HEIGHT }}>
            <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                {clubs.map((c, i) => {
                    const x = graphX(clubStart(c));
                    const y = laneY(i);
                    const d = i === main ? `M${x} ${y} L100 ${y}` : `M${x - 5} ${laneY(main)} C${x - 2} ${laneY(main)} ${x - 3} ${y} ${x} ${y} L100 ${y}`;
                    return <path key={c.name} d={d} fill="none" stroke={c.accent} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
                })}
            </svg>
            {clubs.map((c, i) => {
                const x = graphX(clubStart(c));
                const late = x > 70;
                return (
                    <div key={c.name}>
                        <span
                            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-[#0b0a12]"
                            style={{ left: `${x}%`, top: laneY(i), borderColor: c.accent }}
                        />
                        <span
                            className={`absolute whitespace-nowrap font-mono text-[13px] font-semibold leading-none ${late ? "-translate-x-full -translate-y-1/2 pr-4" : "-translate-y-[21px] pl-1"}`}
                            style={{ left: `${x}%`, top: laneY(i), color: c.accent }}
                        >
                            {c.branch}
                        </span>
                    </div>
                );
            })}
            <span className="gg-head absolute inset-y-0 hidden w-px -translate-x-1/2 bg-white/60">
                <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white" />
            </span>
        </div>
    );
}
