import { gsap } from "@/lib/gsap";
import { beginFrame } from "./stage";

/**
 * The fire and light of a letter being sent: sparks and a burning trail over the page (`front`), and shockwaves and
 * fireworks in the sky behind it (`back`), where they never get in the way of reading. Draws only while something is
 * alight. Everything is placed in screen pixels.
 */

type Rgb = readonly [number, number, number];
const GOLD: Rgb = [255, 196, 96];
const EMBER: Rgb = [255, 116, 48];
const RED: Rgb = [255, 62, 46];
const PALE: Rgb = [255, 240, 214];
const JADE: Rgb = [92, 226, 178];
const VIOLET: Rgb = [178, 132, 255];

/** A spark: thrown at (vx, vy), slowed by the air (`drag`) and pulled down (`fall`). Where it is follows from its age. */
type Spark = { x: number; y: number; vx: number; vy: number; drag: number; fall: number; born: number; life: number; size: number; tail: number; from: Rgb; to: Rgb; twinkle: number };
type Ring = { x: number; y: number; r: number; born: number; life: number; width: number; colour: Rgb };
type Flash = { x: number; y: number; r: number; born: number; life: number; colour: Rgb; strength: number };
type Layer = { canvas: HTMLCanvasElement; sparks: Spark[]; rings: Ring[]; flashes: Flash[]; clean: boolean };

const between = (a: number, b: number) => a + Math.random() * (b - a);
const css = (c: Rgb, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const place = (s: Spark, age: number) => {
    const gone = (1 - Math.exp(-s.drag * age)) / s.drag;
    return [s.x + s.vx * gone, s.y + s.vy * gone + (s.fall / s.drag) * (age - gone)] as const;
};

/** Points round a four-bladed throwing star, out to 1 at the tips. */
const shuriken = (n: number, turn: number) =>
    Array.from({ length: n }, (_, i) => {
        const t = (i / n) * 8;
        const [k, f] = [Math.floor(t), t % 1];
        const corner = (j: number) => {
            const [a, r] = [(j * Math.PI) / 4 + turn, j % 2 ? 0.36 : 1];
            return [Math.cos(a) * r, Math.sin(a) * r];
        };
        const [a, b] = [corner(k), corner(k + 1)];
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    });

export function createFireworks(front: HTMLCanvasElement, back: HTMLCanvasElement) {
    const layer = (canvas: HTMLCanvasElement): Layer => ({ canvas, sparks: [], rings: [], flashes: [], clean: true });
    const [near, sky] = [layer(front), layer(back)];
    let now = 0;
    let running = false;
    /** What is on fire (its place, and how big), or null while nothing is */
    let burning: (() => { x: number; y: number; size: number } | null) | null = null;
    let last: { x: number; y: number } | null = null;

    const spark = (on: Layer, s: Partial<Spark> & Pick<Spark, "x" | "y" | "vx" | "vy">) =>
        on.sparks.push({ drag: 2, fall: 120, born: now, life: 0.8, size: 2, tail: 0.05, from: PALE, to: EMBER, twinkle: 0, ...s });

    const burn = () => {
        const at = burning?.();
        if (!at) {
            last = null;
            return;
        }
        // laid down evenly along the way, however far it came since the last frame
        const [dx, dy] = last ? [at.x - last.x, at.y - last.y] : [0, 0];
        const n = Math.min(90, Math.max(3, Math.round(Math.hypot(dx, dy) / 4)));
        for (let i = 0; i < n; i++) {
            const t = i / n;
            const big = 0.6 + at.size * 0.5;
            const a = Math.random() * Math.PI * 2;
            spark(near, {
                x: at.x - dx * t, y: at.y - dy * t, vx: Math.cos(a) * between(4, 46) * big + dx * 1.2, vy: Math.sin(a) * between(4, 46) * big + dy * 1.2,
                fall: 60, life: between(0.35, 1.15), size: between(1.6, 5.2) * big, from: Math.random() < 0.4 ? PALE : GOLD, to: RED,
            });
        }
        last = { x: at.x, y: at.y };
    };

    const draw = (l: Layer) => {
        const alight = l.sparks.length + l.rings.length + l.flashes.length > 0;
        if (!alight && l.clean) return;
        const { ctx, w, h } = beginFrame(l.canvas, 1.5);
        l.clean = !alight;
        ctx.translate(-w / 2, -h / 2);
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (const f of l.flashes) {
            const t = (now - f.born) / f.life;
            const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
            g.addColorStop(0, css(f.colour, f.strength * (1 - t) ** 2));
            g.addColorStop(0.35, css(f.colour, f.strength * 0.3 * (1 - t) ** 2));
            g.addColorStop(1, css(f.colour, 0));
            ctx.fillStyle = g;
            ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        }
        for (const r of l.rings) {
            const t = (now - r.born) / r.life;
            if (t < 0) continue;
            ctx.strokeStyle = css(r.colour, 0.8 * (1 - t) ** 1.6);
            ctx.lineWidth = Math.max(0.5, r.width * (1 - t));
            ctx.beginPath();
            ctx.arc(r.x, r.y, r.r * (1 - (1 - t) ** 3), 0, Math.PI * 2);
            ctx.stroke();
        }
        for (const s of l.sparks) {
            const age = now - s.born;
            if (age < 0) continue;
            const t = age / s.life;
            const glint = s.twinkle && t > 0.45 ? 0.45 + 0.55 * Math.sin(age * 34 + s.twinkle) : 1;
            const alpha = Math.min(1, (1 - t) * 2.2) * glint;
            if (alpha <= 0.01) continue;
            const [x, y] = place(s, age);
            const c = mix(s.from, s.to, Math.min(1, t * 1.15));
            const size = s.size * (1 - t * 0.6);
            // a tail through where it just was, thinning away
            const [mx, my] = place(s, Math.max(0, age - s.tail));
            const [ex, ey] = place(s, Math.max(0, age - s.tail * 2.4));
            ctx.strokeStyle = css(c, alpha * 0.28);
            ctx.lineWidth = size * 0.8;
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(mx, my);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.strokeStyle = css(c, alpha * 0.9);
            ctx.lineWidth = size;
            ctx.beginPath();
            ctx.moveTo(mx, my);
            ctx.lineTo(x + 0.1, y);
            ctx.stroke();
            ctx.fillStyle = css(c, alpha * 0.13);
            ctx.beginPath();
            ctx.arc(x, y, size * 3.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
        const alive = (p: { born: number; life: number }) => now - p.born < p.life;
        l.sparks = l.sparks.filter(alive);
        l.rings = l.rings.filter(alive);
        l.flashes = l.flashes.filter(alive);
    };

    const tick = (_: number, delta: number) => {
        now += Math.min(delta, 60) / 1000;
        burn();
        draw(near);
        draw(sky);
        if (!burning && near.clean && sky.clean) stop();
    };
    const start = () => {
        if (running) return;
        running = true;
        gsap.ticker.add(tick);
    };
    const stop = () => {
        running = false;
        gsap.ticker.remove(tick);
    };

    return {
        /** Sets what `at` returns the place of on fire, until it is given null. */
        burn(at: typeof burning) {
            burning = at;
            last = null;
            start();
        },
        /** A hit: sparks thrown out and a quick ring. `size` 1 is a hand's catch. */
        hit(x: number, y: number, size = 1, flecks: "fire" | "ink" = "fire") {
            start();
            const ink = flecks === "ink";
            near.rings.push({ x, y, r: 70 * size, born: now, life: 0.45, width: 5 * size, colour: ink ? RED : GOLD });
            near.flashes.push({ x, y, r: 90 * size, born: now, life: 0.3, colour: ink ? RED : GOLD, strength: 0.55 });
            for (let i = 0; i < 26 * Math.sqrt(size); i++) {
                const [a, v] = [Math.random() * Math.PI * 2, between(80, 420) * size];
                spark(near, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, drag: 4, fall: 420, life: between(0.3, 0.75), size: between(1.4, 3), from: ink ? RED : PALE, to: ink ? RED : EMBER });
            }
        },
        /** The letter reaching the moon (`r`: the moon's radius): light bursting round it, and waves going out. */
        strike(x: number, y: number, r: number) {
            start();
            sky.flashes.push({ x, y, r: r * 7, born: now, life: 1.3, colour: PALE, strength: 0.75 });
            [0, 0.14, 0.3].forEach((late, i) => sky.rings.push({ x, y, r: r * (5.5 - i * 1.2), born: now + late, life: 1.3, width: 7 - i * 2, colour: i ? GOLD : PALE }));
            for (let i = 0; i < 90; i++) {
                const a = Math.random() * Math.PI * 2;
                const v = between(160, 620) * (r / 60);
                spark(sky, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.6, fall: 90, life: between(0.7, 1.9), size: between(1, 2.6), tail: 0.07, to: GOLD, twinkle: i });
            }
        },
        /** Fireworks over the mountains, one after another, the first of them a throwing star. */
        show() {
            start();
            const [W, H] = [window.innerWidth, window.innerHeight];
            const R = Math.min(W * 0.34, H * 0.36);
            const burst = (x: number, y: number, reach: number, from: Rgb, to: Rgb, star = false) => {
                sky.flashes.push({ x, y, r: reach * 2.1, born: now, life: 0.8, colour: from, strength: 0.42 });
                const drag = 2.1;
                const fly = (dx: number, dy: number, out: Partial<Spark> = {}) =>
                    spark(sky, { x, y, vx: dx * reach * drag, vy: dy * reach * drag, drag, fall: 46, life: between(1.9, 2.9), size: between(2, 3.2), tail: 0.12, from, to, twinkle: 1 + Math.random() * 9, ...out });
                if (star) {
                    for (const [dx, dy] of shuriken(120, -0.35)) fly(dx, dy, { fall: 20, life: between(2.6, 3.1), size: 3.4, tail: 0.07 });
                    for (const [dx, dy] of shuriken(56, -0.35)) fly(dx * 0.56, dy * 0.56, { fall: 20, from: PALE, to: GOLD, life: between(1.7, 2.1) });
                    for (let i = 0; i < 24; i++) fly(Math.cos((i / 24) * Math.PI * 2) * 0.13, Math.sin((i / 24) * Math.PI * 2) * 0.13, { fall: 20, from: PALE, to: PALE });
                    return;
                }
                for (let i = 0; i < 130; i++) {
                    // evenly over a ball, seen from outside: fuller at the rim, like the real thing
                    const up = 1 - (2 * (i + 0.5)) / 130;
                    const round = Math.sqrt(1 - up * up);
                    const a = i * 2.39996;
                    const v = between(0.92, 1.05);
                    fly(Math.cos(a) * round * v, up * v);
                }
                for (let i = 0; i < 26; i++) {
                    const [a, v] = [Math.random() * Math.PI * 2, between(0.1, 0.42)];
                    fly(Math.cos(a) * v, Math.sin(a) * v, { from: PALE, to: GOLD, life: between(0.8, 1.3) });
                }
            };
            // [when, across, up, size, colours]: kept off the middle, where the page says it was sent
            const shells: [number, number, number, number, Rgb, Rgb, boolean?][] = [
                [0, 0.5, 0.27, 0.95, GOLD, RED, true],
                [0.55, 0.13, 0.24, 0.7, JADE, GOLD],
                [0.85, 0.8, 0.34, 0.78, RED, EMBER],
                [1.45, 0.34, 0.56, 0.6, VIOLET, PALE],
                [1.75, 0.64, 0.2, 0.85, GOLD, EMBER],
                [2.3, 0.07, 0.46, 0.6, RED, GOLD],
                [2.5, 0.91, 0.24, 0.6, JADE, PALE],
                // and three at once to finish
                [3.1, 0.2, 0.54, 0.8, GOLD, RED],
                [3.2, 0.52, 0.16, 0.95, PALE, GOLD],
                [3.3, 0.78, 0.22, 0.8, VIOLET, RED],
            ];
            // (on a phone the clear sky is below the rolled-up letter)
            const lower = W < 768 ? 0.34 : 0;
            return shells.map(([at, x, y, size, from, to, star]) => {
                // each goes up from behind the hills, slowing as it climbs, and opens at the top
                const shell = { t: 0 };
                const [x1, y1] = [x * W, Math.min(y + lower, 0.7) * H];
                const [x0, y0] = [x1 + between(-0.05, 0.05) * W, H * 0.84];
                return gsap.to(shell, {
                    t: 1,
                    delay: at,
                    duration: 0.6,
                    ease: "power2.out",
                    onUpdate: () => {
                        const [px, py] = [x0 + (x1 - x0) * shell.t, y0 + (y1 - y0) * shell.t];
                        for (let i = 0; i < 3; i++) spark(sky, { x: px, y: py, vx: between(-14, 14), vy: between(10, 70), fall: 60, life: between(0.3, 0.6), size: between(1, 2.4), from: PALE, to: GOLD });
                    },
                    onComplete: () => {
                        start();
                        burst(x1, y1, R * size, from, to, star);
                    },
                });
            });
        },
        /** Puts everything out at once. */
        clear() {
            burning = null;
            stop();
            for (const l of [near, sky]) {
                l.sparks = [];
                l.rings = [];
                l.flashes = [];
                l.clean = true;
                beginFrame(l.canvas, 1.5);
            }
        },
    };
}
export type Fireworks = ReturnType<typeof createFireworks>;
