import { drawNinja, ninjaAtRest, type NinjaLook, type NinjaState, type Sword } from "@/components/story/ninja3d";
import { rand } from "@/components/story/stage";

/**
 * The opening scene, in real 3D: a floor, a corridor of torii gates, the ninja and its sword, and what the strike
 * does to the ground, all seen by one camera that can go anywhere. The intro plays it in ink on paper; the hero
 * holds its last frame at night, so the paper burns away onto exactly the same shot.
 *
 * World units are the ninja's (it stands about 1.7 tall); y is up, and the blade is planted at the origin.
 */
type P3 = [number, number, number];

export type SceneState = {
    ninja: Omit<NinjaState, "x" | "y" | "size"> & { sword: Sword };
    /** Where the ninja's feet (or hips, in the air) are. */
    at: { x: number; y: number; z: number };
    /** The camera looks at (tx, ty, tz) from `dist` away; that point is shown at (ox, oy) of the screen. */
    cam: { tx: number; ty: number; tz: number; dist: number; az: number; el: number; roll: number; ox: number; oy: number };
    /** The ninja has left the scene. */
    away?: boolean;
    /** Opacities. */
    floor: number;
    gates: number;
    drops: number;
    embers: number;
    /** How far the cracks have run, 0 to 1. */
    cracks: number;
    /** Seconds since the ground broke; negative before. */
    burst: number;
    /** The blade leaves its arc in the air. */
    trail: number;
    /** The ground around the blade, pushed up in slabs, 0 to 1. */
    heave: number;
    /** Light bursting up out of the strike, 0 to 1. */
    flare: number;
    /** Ink lines converging on the strike, 0 to 1. */
    lines: number;
};

export type SceneLook = { ninja: NinjaLook; ink: string; gate: [string, string, string]; crack: string };

const DEG = Math.PI / 180;
/** How far in front of the kneeling ninja the blade stands. */
const REACH = 0.52;
const FACING = -50;

/** The last frame of the intro, and the hero. `wide`: the ninja to the right, beside the name. */
export const finalFrame = (wide: boolean): SceneState => {
    return {
        ninja: { ...ninjaAtRest(), yaw: FACING, kneel: 1, wind: 0, sword: { gripY: 0.44, gripZ: REACH, angle: -90, length: 0.86, heat: 1 } },
        at: { x: -Math.sin(FACING * DEG) * REACH, y: 0, z: -Math.cos(FACING * DEG) * REACH },
        cam: { tx: 0, ty: 0, tz: 0, dist: 4.4, az: 0, el: 9, roll: 0, ox: wide ? 0.8 : 0.42, oy: 0.88 },
        floor: 0,
        gates: 0,
        drops: 0,
        embers: 1,
        cracks: 1,
        burst: -1,
        trail: 0,
        heave: 0,
        flare: 0,
        lines: 0,
    };
};

/** Where the ninja stands on a canvas showing `s` (camera straight on): its feet, from the middle, and its size. */
export const stance = ({ at, cam }: SceneState, w: number, h: number) => {
    const [ce, se] = [Math.cos(cam.el * DEG), Math.sin(cam.el * DEG)];
    const size = (h * 1.2) / (cam.dist - at.z * ce);
    return { x: (cam.ox - 0.5) * w + at.x * size, y: (cam.oy - 0.5) * h + at.z * se * size, size };
};

const CRACKS = Array.from({ length: 11 }, (_, i) => {
    const pts: [number, number][] = [[0, 0]];
    let a = (i / 11) * Math.PI * 2 + rand(i + 5) * 0.4;
    let r = 0;
    const long = 5 + Math.floor(rand(i + 20) * 4);
    for (let j = 0; j < long; j++) {
        a += (rand(i * 9 + j) - 0.5) * 0.55;
        r += 0.16 + rand(i * 9 + j + 300) * 0.24;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
});

/** Slabs of ground thrown up by the strike: direction, speed, size and tumble. A few come at the camera. */
const SHARDS = Array.from({ length: 96 }, (_, i) => {
    const near = i % 5 === 0;
    const slab = i % 11 === 3; // a few big ones, slower and heavier
    const a = near ? Math.PI / 2 + (i % 2 ? 1 : -1) * (0.38 + rand(i + 400) * 0.5) : rand(i + 400) * Math.PI * 2;
    const out = near ? 3.4 + rand(i + 440) * 2 : 1 + rand(i + 440) * 4.2;
    return {
        v: [Math.cos(a) * out, (slab ? 3 : 2.6) + rand(i + 480) * (slab ? 2.4 : 5), Math.sin(a) * out] as P3,
        size: slab ? 0.34 + rand(i + 520) * 0.2 : 0.05 + rand(i + 520) * 0.18,
        spin: [rand(i + 560) * 9 - 4.5, rand(i + 600) * 9 - 4.5] as const,
        sides: Array.from({ length: 5 }, (_, j) => 0.6 + rand(i * 5 + j + 640) * 0.6),
    };
});

/** Slabs of floor between the cracks, tipped up around the ninja like the rim of a crater (lower on the camera's side). */
const SLABS = Array.from({ length: 13 }, (_, i) => ({
    a: ((i + 0.5) / 13) * Math.PI * 2,
    half: (Math.PI / 13) * (0.72 + rand(i + 1600) * 0.22),
    inner: 0.85 + rand(i + 1620) * 0.25,
    outer: 1.75 + rand(i + 1640) * 0.95,
    rise: (0.55 + rand(i + 1660) * 0.75) * (1 - 0.8 * Math.max(0, Math.sin(((i + 0.5) / 13) * Math.PI * 2))),
}));

/** Dust thrown out along the floor. */
const DUST = Array.from({ length: 34 }, (_, i) => ({ a: (i / 34) * Math.PI * 2 + rand(i + 1700) * 0.2, v: 2.2 + rand(i + 1740) * 3.6, size: 0.45 + rand(i + 1780) * 0.7 }));

const DROPS = Array.from({ length: 90 }, (_, i) => {
    const a = rand(i + 900) * Math.PI * 2;
    const r = 0.9 + rand(i + 1000) * 3;
    return { x: Math.cos(a) * r, y: (rand(i + 1100) - 0.45) * 3.6, z: Math.sin(a) * r, size: 0.012 + rand(i + 1200) ** 3 * 0.075, red: i % 4 === 0 };
});

export function createScene(look: SceneLook) {
    const past: { a: { x: number; y: number }; b: { x: number; y: number }; t: number }[] = [];

    /** Draws a frame on a canvas whose origin is its middle; returns where the blade meets the ground, from the top left. */
    return (ctx: CanvasRenderingContext2D, w: number, h: number, s: SceneState, time: number) => {
        const { cam } = s;
        const focal = h * 1.2;
        const [ca, sa] = [Math.cos(cam.az * DEG), Math.sin(cam.az * DEG)];
        const [ce, se] = [Math.cos(cam.el * DEG), Math.sin(cam.el * DEG)];
        /** World to screen: x, y, pixels per unit there, and distance from the camera. */
        const see = ([x, y, z]: P3) => {
            [x, y, z] = [x - cam.tx, y - cam.ty, z - cam.tz];
            [x, z] = [x * ca - z * sa, x * sa + z * ca];
            [y, z] = [y * ce - z * se, y * se + z * ce];
            const d = cam.dist - z;
            const k = focal / Math.max(0.05, d);
            return { x: x * k, y: -y * k, k, d };
        };
        const fog = (d: number) => Math.max(0, Math.min(1, 1.15 - d / 46));
        const line = (a: P3, b: P3) => {
            const [p, q] = [see(a), see(b)];
            if (p.d < 0.3 || q.d < 0.3) return false;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            return true;
        };

        ctx.save();
        ctx.translate((cam.ox - 0.5) * w, (cam.oy - 0.5) * h);
        ctx.rotate(cam.roll * DEG);

        /** The shockwave travelling out through the floor: how high it lifts things at (x, z). */
        const wave = (x: number, z: number) => {
            if (s.burst < 0 || s.burst > 1.5) return 0;
            const off = Math.hypot(x, z) - s.burst * 17;
            return 0.75 * Math.exp(-off * off * 0.35) * (1 - s.burst / 1.5);
        };

        // the floor's boards, running to the vanishing point
        if (s.floor > 0.01) {
            ctx.strokeStyle = look.ink;
            ctx.lineWidth = 1.2;
            for (let x = -13; x <= 13; x++)
                for (let z = -54, step = 4; z < 10; z += step) {
                    step = s.burst >= 0 && z > -26 ? 1 : 4; // (finer near the strike, where the wave bends them)
                    const d = see([x, 0, z + step / 2]).d;
                    if (d < 0.3) continue;
                    ctx.globalAlpha = s.floor * 0.34 * fog(d);
                    ctx.beginPath();
                    if (line([x, wave(x, z), z], [x, wave(x, z + step), z + step])) ctx.stroke();
                }
        }

        // the cracks, on the ground and glowing
        if (s.cracks > 0.001) {
            ctx.lineCap = ctx.lineJoin = "round";
            const o = see([0, 0, 0]);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 2.1);
            g.addColorStop(0, "rgba(255,122,26,0.42)");
            g.addColorStop(1, "rgba(255,122,26,0)");
            ctx.save();
            ctx.globalAlpha = s.cracks;
            ctx.translate(o.x, o.y);
            ctx.scale(o.k, o.k * Math.max(0.12, Math.abs(se)));
            ctx.fillStyle = g;
            ctx.fillRect(-2.2, -2.2, 4.4, 4.4);
            ctx.restore();
            const smoulder = 0.82 + Math.sin(time * 2.6) * 0.18;
            for (const [width, alpha, colour] of [[0.11, 0.2, look.crack], [0.05, 0.5, look.crack], [0.018, 1, "#ffd9a0"]] as const) {
                ctx.strokeStyle = colour;
                for (const c of CRACKS) {
                    const reach = s.cracks * (c.length - 1);
                    ctx.beginPath();
                    c.forEach(([x, z], j) => {
                        if (j - 1 >= reach) return;
                        const t = j === 0 ? 0 : Math.min(1, reach - (j - 1));
                        const from = c[Math.max(0, j - 1)];
                        const p = see([from[0] + (x - from[0]) * t, 0, from[1] + (z - from[1]) * t]);
                        if (j) ctx.lineTo(p.x, p.y);
                        else ctx.moveTo(p.x, p.y);
                    });
                    ctx.globalAlpha = alpha * smoulder;
                    ctx.lineWidth = width * o.k;
                    ctx.stroke();
                }
            }
        }

        // rings of force running out along the ground
        if (s.burst >= 0 && s.burst < 0.9)
            for (const lag of [0, 0.1, 0.24]) {
                const t = (s.burst - lag) / 0.75;
                if (t <= 0 || t >= 1) continue;
                ctx.globalAlpha = (1 - t) * 0.9;
                ctx.strokeStyle = lag ? look.ink : look.crack;
                ctx.beginPath();
                for (let i = 0; i <= 48; i++) {
                    const a = (i / 48) * Math.PI * 2;
                    const r = 0.3 + (1 - (1 - t) ** 3) * 9;
                    const p = see([Math.cos(a) * r, 0, Math.sin(a) * r]);
                    if (p.d < 0.3) continue;
                    ctx.lineTo(p.x, p.y);
                }
                ctx.lineWidth = 20 * (1 - t);
                ctx.stroke();
            }

        const items: { d: number; draw: () => void }[] = [];

        /** An upright box, drawn by the faces that show. */
        const box = (cx: number, cy: number, cz: number, bw: number, bh: number, bd: number, tones: [string, string, string], alpha: number) => {
            const [x0, x1, y0, y1, z0, z1] = [cx - bw / 2, cx + bw / 2, cy - bh / 2, cy + bh / 2, cz - bd / 2, cz + bd / 2];
            const eye = [cam.tx + cam.dist * sa * ce, cam.ty + cam.dist * se, cam.tz + cam.dist * ca * ce];
            const faces: [P3[], string][] = [];
            if (eye[0] > x1) faces.push([[[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], tones[2]]);
            if (eye[0] < x0) faces.push([[[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], tones[2]]);
            if (eye[1] > y1) faces.push([[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], tones[1]]);
            if (eye[1] < y0) faces.push([[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], tones[2]]);
            if (eye[2] > z1) faces.push([[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], tones[0]]);
            if (eye[2] < z0) faces.push([[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], tones[0]]);
            for (const [corners, tone] of faces) {
                const pts = corners.map(see);
                if (pts.some((p) => p.d < 0.25)) continue;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = ctx.strokeStyle = tone;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
        };
        if (s.gates > 0.01)
            for (let i = 0; i < 11; i++) {
                if (i === 2) continue; // room for the leap, and for the camera to go round it
                const z = 8 - i * 5;
                const d = see([0, 2, z]).d;
                const alpha = s.gates * fog(d) * Math.max(0, Math.min(1, (d - 0.6) / 1.2));
                if (alpha < 0.01) continue;
                items.push({
                    d,
                    draw: () => {
                        const y = wave(0, z) * 1.3; // the wave throws the gates up as it passes under them
                        for (const x of [-2.7, 2.7]) box(x, 2.1 + y, z, 0.36, 4.2, 0.36, look.gate, alpha);
                        box(0, 3.45 + y * 1.1, z, 6.4, 0.28, 0.22, look.gate, alpha);
                        box(0, 4.3 + y * 1.25, z, 7.6, 0.3, 0.4, look.gate, alpha);
                        box(0, 4.58 + y * 1.4, z, 8.2, 0.26, 0.6, ["#1c1716", "#352e2c", "#0c0a0a"], alpha);
                    },
                });
            }

        if (s.drops > 0.01)
            for (const p of DROPS) {
                const q = see([s.at.x + p.x, s.at.y + p.y, s.at.z + p.z]);
                if (q.d < 0.35) continue;
                items.push({
                    d: q.d,
                    draw: () => {
                        ctx.globalAlpha = s.drops * Math.min(1, (q.d - 0.35) / 0.8);
                        ctx.fillStyle = p.red ? "#c4161c" : look.ink;
                        ctx.beginPath();
                        ctx.arc(q.x, q.y, Math.max(0.8, p.size * q.k), 0, Math.PI * 2);
                        ctx.fill();
                    },
                });
            }

        if (s.heave > 0.01)
            for (const g of SLABS) {
                const at = (a: number, r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r];
                const up = g.rise * s.heave;
                const top = [at(g.a - g.half, g.outer, up), at(g.a + g.half, g.outer, up), at(g.a + g.half * 0.9, g.inner, 0), at(g.a - g.half * 0.9, g.inner, 0)].map(see);
                const [f0, f1] = [at(g.a - g.half, g.outer, 0), at(g.a + g.half, g.outer, 0)].map(see);
                if ([...top, f0, f1].some((p) => p.d < 0.3)) continue;
                items.push({
                    d: see(at(g.a, (g.inner + g.outer) / 2, 0)).d,
                    draw: () => {
                        const face = (pts: typeof top, tone: string, alpha: number) => {
                            ctx.globalAlpha = alpha;
                            ctx.fillStyle = tone;
                            ctx.beginPath();
                            pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
                            ctx.closePath();
                            ctx.fill();
                        };
                        const show = Math.min(1, s.heave * 3);
                        face([top[0], top[3], f0], "#5e2208", show);
                        face([top[1], top[2], f1], "#5e2208", show);
                        face([top[0], top[1], f1, f0], "#ff8a2a", show); // the broken edge, lit from below
                        face(top, look.ink, show * 0.94);
                    },
                });
            }

        if (s.burst >= 0 && s.burst < 1.7)
            for (const p of DUST) {
                const t = s.burst;
                const r = 0.4 + p.v * (1 - Math.exp(-t * 2.6));
                const q = see([Math.cos(p.a) * r, 0.12 + t * 0.35, Math.sin(p.a) * r]);
                if (q.d < 0.9) continue;
                items.push({
                    d: q.d,
                    draw: () => {
                        const size = p.size * (0.5 + t * 1.3) * q.k;
                        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, size);
                        g.addColorStop(0, "rgba(70,52,40,0.5)");
                        g.addColorStop(1, "rgba(70,52,40,0)");
                        ctx.globalAlpha = Math.min(1, t * 10) * (1 - t / 1.7) * Math.min(1, (q.d - 0.9) / 0.8);
                        ctx.fillStyle = g;
                        ctx.fillRect(q.x - size, q.y - size, size * 2, size * 2);
                    },
                });
            }

        if (s.burst >= 0 && s.burst < 1.9)
            for (const g of SHARDS) {
                const t = s.burst;
                // (from the rim, so the ninja stays in sight)
                const c: P3 = [g.v[0] * (t + 0.24), g.v[1] * t - 4.9 * t * t, g.v[2] * (t + 0.24)];
                if (c[1] < -0.2) continue;
                const mid = see(c);
                if (mid.d < 0.4) continue;
                const [r1, r2] = [g.spin[0] * t, g.spin[1] * t];
                const corner = (j: number, back: number): P3 => {
                    const a = (j / 5) * Math.PI * 2;
                    const [u, v] = [Math.cos(a) * g.size * g.sides[j], Math.sin(a) * g.size * g.sides[j]];
                    const [y, z] = [v * Math.cos(r1) - back * Math.sin(r1), v * Math.sin(r1) + back * Math.cos(r1)];
                    return [c[0] + u * Math.cos(r2) + z * Math.sin(r2), c[1] + y, c[2] - u * Math.sin(r2) + z * Math.cos(r2)];
                };
                items.push({
                    d: mid.d,
                    draw: () => {
                        ctx.globalAlpha = Math.min(1, (1.9 - t) * 2) * Math.min(1, (mid.d - 0.4) / 0.5);
                        for (const [back, tone] of [[-0.05, "#8a3a12"], [0, look.ink]] as const) {
                            ctx.beginPath();
                            for (let j = 0; j < 5; j++) {
                                const p = see(corner(j, back));
                                if (j) ctx.lineTo(p.x, p.y);
                                else ctx.moveTo(p.x, p.y);
                            }
                            ctx.closePath();
                            ctx.fillStyle = tone;
                            ctx.fill();
                        }
                    },
                });
            }

        const n = see([s.at.x, s.at.y, s.at.z]);
        if (n.d > 0.3 && !s.away)
            items.push({
                d: n.d,
                draw: () => {
                    // its shadow on the floor, shrinking as it leaves the ground
                    const o = see([s.at.x, 0, s.at.z]);
                    const r = 0.62 / (1 + Math.max(0, s.at.y) * 0.5);
                    ctx.globalAlpha = 0.28 / (1 + Math.max(0, s.at.y) * 0.6);
                    ctx.fillStyle = "#000";
                    ctx.beginPath();
                    ctx.ellipse(o.x, o.y, r * o.k, r * o.k * Math.max(0.05, Math.abs(se)), 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    const { blade } = drawNinja(ctx, { ...s.ninja, x: n.x, y: n.y, size: n.k, yaw: s.ninja.yaw - cam.az, tilt: cam.el }, time, look.ninja);
                    // the arc the blade tears through the air
                    if (blade && s.trail > 0.01) past.push({ a: blade.guard, b: blade.tip, t: time });
                    while (past.length && time - past[0].t > 0.16) past.shift();
                    if (past.length > 1) {
                        ctx.globalAlpha = 1;
                        for (let i = 1; i < past.length; i++) {
                            const [p, q] = [past[i - 1], past[i]];
                            ctx.fillStyle = `rgba(255,${120 + (i / past.length) * 120},${40 + (i / past.length) * 150},${(i / past.length) * 0.9})`;
                            ctx.beginPath();
                            ctx.moveTo(p.a.x, p.a.y);
                            ctx.lineTo(p.b.x, p.b.y);
                            ctx.lineTo(q.b.x, q.b.y);
                            ctx.lineTo(q.a.x, q.a.y);
                            ctx.fill();
                        }
                    }
                },
            });

        items.sort((a, b) => b.d - a.d).forEach((i) => i.draw());

        // light bursting up out of the wound: a column, and rays fanning from its foot
        if (s.flare > 0.01) {
            const o = see([0, 0, 0]);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.translate(o.x, o.y);
            for (let i = 0; i < 13; i++) {
                const a = -Math.PI / 2 + (i === 0 ? 0 : (rand(i + 1800) - 0.5) * 2.7);
                const long = (i === 0 ? 5 : 1.6 + rand(i + 1820) * 2.6) * o.k * (0.6 + s.flare * 0.4);
                const wide = (i === 0 ? 0.3 : 0.1 + rand(i + 1840) * 0.14) * o.k * s.flare;
                const g = ctx.createLinearGradient(0, 0, Math.cos(a) * long, Math.sin(a) * long);
                g.addColorStop(0, i === 0 ? "rgba(255,236,190,0.95)" : "rgba(255,150,60,0.6)");
                g.addColorStop(1, "rgba(255,110,30,0)");
                ctx.globalAlpha = s.flare;
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(Math.sin(a) * wide * 0.25, -Math.cos(a) * wide * 0.25);
                ctx.lineTo(Math.cos(a) * long + Math.sin(a) * wide, Math.sin(a) * long - Math.cos(a) * wide);
                ctx.lineTo(Math.cos(a) * long - Math.sin(a) * wide, Math.sin(a) * long + Math.cos(a) * wide);
                ctx.lineTo(-Math.sin(a) * wide * 0.25, Math.cos(a) * wide * 0.25);
                ctx.fill();
            }
            ctx.restore();
        }

        if (s.lines > 0.01) {
            const o = see([0, 0.15, 0]);
            ctx.fillStyle = look.ink;
            const far = Math.hypot(w, h) * 1.2;
            for (let i = 0; i < 64; i++) {
                const a = (i / 64) * Math.PI * 2 + rand(i + 1900) * 0.07;
                const from = h * (0.34 + rand(i + 1970) * 0.3) * (2 - s.lines);
                const half = 0.004 + rand(i + 2040) * 0.014;
                ctx.globalAlpha = s.lines * 0.9;
                ctx.beginPath();
                ctx.moveTo(o.x + Math.cos(a) * from, o.y + Math.sin(a) * from);
                ctx.lineTo(o.x + Math.cos(a - half) * far, o.y + Math.sin(a - half) * far);
                ctx.lineTo(o.x + Math.cos(a + half) * far, o.y + Math.sin(a + half) * far);
                ctx.fill();
            }
        }

        // embers off the cracks, forever
        if (s.embers > 0.01)
            for (let i = 0; i < 34; i++) {
                const life = (time * (0.22 + rand(i + 1300) * 0.2) + rand(i + 1340)) % 1;
                const a = rand(i + 1380) * Math.PI * 2;
                const r = rand(i + 1420) * 1.9;
                const p = see([Math.cos(a) * r + Math.sin(time + i) * 0.12 * life, life * (1 + rand(i + 1460) * 1.5), Math.sin(a) * r]);
                if (p.d < 0.3) continue;
                ctx.globalAlpha = s.embers * (1 - life) * Math.min(1, life * 8);
                ctx.fillStyle = i % 3 ? "#ffb347" : "#ff7a1a";
                ctx.beginPath();
                ctx.arc(p.x, p.y, (0.008 + rand(i + 1500) * 0.013) * p.k, 0, Math.PI * 2);
                ctx.fill();
            }

        ctx.restore();
        const o = see([0, 0, 0]);
        return { x: cam.ox * w + o.x, y: cam.oy * h + o.y };
    };
}
