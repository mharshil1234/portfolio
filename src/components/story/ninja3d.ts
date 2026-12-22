/**
 * The story's ninja: a small jointed figure in real 3D, drawn on a canvas.
 * Bones are directions in the body's own frame (x: its left, y: up the spine, z: the way it faces), so any two
 * poses can be blended without the limbs changing length. The result is turned, put in perspective, sorted by
 * depth and filled in two tones.
 */
type V = [number, number, number];

const BONES = ["spine", "head", "armL", "foreL", "armR", "foreR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"] as const;
type Bone = (typeof BONES)[number];
type Pose = Record<Bone, V>;

const LENGTH: Record<Bone, number> = {
    spine: 0.5, head: 0.27,
    armL: 0.29, foreL: 0.29, armR: 0.29, foreR: 0.29,
    thighL: 0.43, shinL: 0.42, footL: 0.15, thighR: 0.43, shinR: 0.42, footR: 0.15,
};

const STAND: Pose = {
    spine: [0, 1, 0.03], head: [0, 1, 0.1],
    armL: [0.45, -1, -0.12], foreL: [0.1, -1, 0.4], armR: [-0.45, -1, -0.12], foreR: [-0.1, -1, 0.4],
    thighL: [0.25, -1, 0.22], shinL: [0.08, -1, -0.12], footL: [0.15, -0.25, 1],
    thighR: [-0.25, -1, -0.18], shinR: [-0.08, -1, -0.2], footR: [-0.2, -0.25, 1],
};
const CROUCH: Pose = {
    spine: [0, 0.8, 0.7], head: [0, 1, 0.35],
    armL: [0.45, -0.2, -1], foreL: [0.2, 0.1, -1], armR: [-0.45, -0.2, -1], foreR: [-0.2, 0.1, -1],
    thighL: [0.45, -0.35, 1], shinL: [0, -1, -0.65], footL: [0.15, -0.25, 1],
    thighR: [-0.45, -0.5, 0.8], shinR: [0, -1, -0.85], footR: [-0.15, -0.25, 1],
};
const LEAP: Pose = {
    spine: [0, 1, 0.2], head: [0, 1, 0.1],
    armL: [0.6, 0.75, 0.5], foreL: [0.1, 1, 0.5], armR: [-0.8, -0.4, -0.7], foreR: [-0.4, -0.5, -1],
    thighL: [0.25, -0.15, 1], shinL: [0, -1, -0.35], footL: [0, -0.8, 0.6],
    thighR: [-0.15, -1, -0.45], shinR: [0, -0.8, -0.9], footR: [0, -0.9, -0.3],
};
// face down along the line of flight: arms swept back like wings, one leg tucked, head up
const FLY: Pose = {
    spine: [0, 1, -0.06], head: [0, 1, -0.4],
    armL: [0.8, -1, -0.3], foreL: [0.42, -1, -0.3], armR: [-0.8, -1, -0.3], foreR: [-0.42, -1, -0.3],
    thighL: [0.1, -1, 0.02], shinL: [0.05, -1, -0.12], footL: [0, -1, 0.15],
    thighR: [-0.16, -1, 0.5], shinR: [-0.02, -1, -0.75], footR: [0, -1, -0.2],
};

/** Everything the scroll timeline animates. Angles in degrees, x/y in pixels from the middle of the canvas. */
export type NinjaState = {
    x: number;
    y: number;
    /** Pixels per unit; the ninja stands about 1.7 units tall. */
    size: number;
    /** 0 faces the viewer, 90 the right of the screen, 180 into it. */
    yaw: number;
    /** 90 is face down along the direction faced; 360 a whole forward somersault. */
    pitch: number;
    /** Spin around its own spine. */
    spin: number;
    /** Lean of the whole figure in the plane of the screen. */
    bank: number;
    /** 1: (x, y) is the ground under its feet. 0: (x, y) is its hips. */
    ground: number;
    crouch: number;
    leap: number;
    fly: number;
    /** 0: a breeze from the right. 1: the wind of flight, straight back at the viewer. */
    wind: number;
    /** Running, 0 to 1, and how far through the stride (in radians). */
    run?: number;
    stride?: number;
    /** Somersault in the air, in degrees: a turn about the hips that leaves the ground line alone. */
    flip?: number;
    /** The throwing arm, in degrees from hanging down: 90 straight ahead, 180 up, more is behind. */
    arm?: number;
};

export const ninjaAtRest = (): NinjaState => ({
    x: 0, y: 0, size: 120, yaw: 58, pitch: 0, spin: 0, bank: 0, ground: 1, crouch: 0, leap: 0, fly: 0, wind: 0,
});

const RAD = Math.PI / 180;
/** How far the ninja's own camera stands from it, in units. Close, so limbs nearer the viewer loom. */
const EYE = 3.4;

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const unit = (v: V): V => {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
};

type Dot = { x: number; y: number; r: number };

/** Outline around a few circles: a limb is two of them, the torso four. */
function hull(dots: Dot[]) {
    const pts: [number, number][] = [];
    for (const d of dots) for (let i = 0; i < 18; i++) pts.push([d.x + Math.cos((i / 9) * Math.PI) * d.r, d.y + Math.sin((i / 9) * Math.PI) * d.r]);
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list: [number, number][]) => {
        const out: [number, number][] = [];
        for (const p of list) {
            while (out.length > 1) {
                const [a, b] = [out[out.length - 2], out[out.length - 1]];
                if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
                out.pop();
            }
            out.push(p);
        }
        out.pop();
        return out;
    };
    const path = new Path2D();
    [...half(pts), ...half(pts.reverse())].forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    return path;
}

const CLOTH = ["#8f8a92", "#ece6da"] as const;
const WRAP = ["#6d6066", "#c9b99f"] as const;
const DARK = ["#1a1218", "#43303a"] as const;
const RED = ["#7a1015", "#d8232a"] as const;

/** The ninja run: leaning in, arms trailing, legs scissoring with the stride. */
function running(stride: number): Pose {
    const leg = (a: number): [V, V] => [
        [0, -1, Math.sin(a) * 0.95],
        [0, -1, Math.sin(a) * 0.5 - 0.35 - Math.max(0, Math.cos(a)) * 1.1],
    ];
    const [thighL, shinL] = leg(stride);
    const [thighR, shinR] = leg(stride + Math.PI);
    return {
        spine: [0, 1, 0.6], head: [0, 1, 0.2],
        armL: [0.35, -0.3, -1], foreL: [0.1, 0.05, -1], armR: [-0.35, -0.3, -1], foreR: [-0.1, 0.05, -1],
        thighL, shinL, footL: [0, -0.35, 1], thighR, shinR, footR: [0, -0.35, 1],
    };
}

/** Draws the ninja; `time` (seconds) keeps the headband and its breathing alive while the scroll rests. */
export function drawNinja(ctx: CanvasRenderingContext2D, s: NinjaState, time: number) {
    const pose = {} as Pose;
    for (const b of BONES) pose[b] = unit(lerp(lerp(lerp(STAND[b], CROUCH[b], s.crouch), LEAP[b], s.leap), FLY[b], s.fly));

    if (s.run) {
        const r = running(s.stride ?? 0);
        for (const b of BONES) pose[b] = unit(lerp(pose[b], r[b], s.run));
    }
    if (s.arm !== undefined) {
        const a = s.arm * RAD;
        pose.armR = unit([-0.12, -Math.cos(a), Math.sin(a)]);
        const b = a + (s.arm > 120 ? 0.7 : 0.1); // the elbow folds as it winds up
        pose.foreR = unit([-0.05, -Math.cos(b), Math.sin(b)]);
    }

    const [cy, sy] = [Math.cos(s.yaw * RAD), Math.sin(s.yaw * RAD)];
    let [cp, sp] = [Math.cos(s.pitch * RAD), Math.sin(s.pitch * RAD)];
    const [cs, ss] = [Math.cos(s.spin * RAD), Math.sin(s.spin * RAD)];
    const [cb, sb] = [Math.cos(s.bank * RAD), Math.sin(s.bank * RAD)];
    /** Body frame to view frame: x right, y up, z toward the viewer. */
    const turn = ([x, y, z]: V): V => {
        [x, z] = [x * cs + z * ss, -x * ss + z * cs];
        [y, z] = [y * cp - z * sp, y * sp + z * cp];
        [x, z] = [x * cy + z * sy, -x * sy + z * cy];
        return [x * cb + y * sb, y * cb - x * sb, z];
    };

    // joints
    const breath = 1 + Math.sin(time * 2.2) * 0.012 * (1 - s.fly);
    const hip: V = [0, 0, 0];
    const chest = add(hip, pose.spine, LENGTH.spine * breath);
    const head = add(chest, pose.head, LENGTH.head);
    const limb = (from: V, ...bones: Bone[]) => {
        const out = [from];
        for (const b of bones) out.push(add(out[out.length - 1], pose[b], LENGTH[b]));
        return out;
    };
    const armL = limb(add(chest, [0.2, -0.05, 0]), "armL", "foreL");
    const armR = limb(add(chest, [-0.2, -0.05, 0]), "armR", "foreR");
    const legL = limb([0.1, -0.02, 0], "thighL", "shinL", "footL");
    const legR = limb([-0.1, -0.02, 0], "thighR", "shinR", "footR");

    const lowest = Math.min(...[...legL, ...legR].map((p) => turn(p)[1])) - 0.05;
    const oy = s.y + lowest * s.size * s.ground;
    if (s.flip) [cp, sp] = [Math.cos((s.pitch + s.flip) * RAD), Math.sin((s.pitch + s.flip) * RAD)];
    const see = (v: V, r: number): Dot & { z: number } => {
        const k = (EYE / Math.max(0.4, EYE - v[2])) * s.size;
        return { x: s.x + v[0] * k, y: oy - v[1] * k, r: r * k, z: v[2] };
    };

    const parts: { z: number; draw: () => void }[] = [];
    const solid = (joints: [V, number][], [shade, light]: readonly [string, string], lift = 0) => {
        const dots = joints.map(([p, r]) => see(turn(p), r));
        parts.push({
            z: dots.reduce((a, d) => a + d.z, 0) / dots.length + lift,
            draw: () => {
                const path = hull(dots);
                ctx.lineWidth = Math.max(1.5, s.size * 0.028);
                ctx.strokeStyle = "#0b0a12";
                ctx.stroke(path);
                ctx.fillStyle = shade;
                ctx.fill(path);
                // lit from the upper left
                ctx.save();
                ctx.clip(path);
                ctx.fillStyle = light;
                ctx.fill(hull(dots.map((d) => ({ x: d.x - d.r * 0.38, y: d.y - d.r * 0.3, r: d.r * 0.92 }))));
                ctx.restore();
            },
        });
    };

    solid([[add(chest, [0.15, -0.05, 0]), 0.115], [add(chest, [-0.15, -0.05, 0]), 0.115], [[0.07, 0.02, 0], 0.115], [[-0.07, 0.02, 0], 0.115]], CLOTH);
    // the sash: points around the waist, so it is a band from every side
    const waist = add(hip, pose.spine, 0.15);
    solid([[add(waist, [0.145, 0, 0]), 0.036], [add(waist, [-0.145, 0, 0]), 0.036], [add(waist, [0, 0, 0.09]), 0.036], [add(waist, [0, 0, -0.09]), 0.036]], RED, 0.09);
    solid([[chest, 0.07], [head, 0.07]], CLOTH, -0.02);
    for (const [a, b, c] of [armL, armR]) {
        solid([[a, 0.088], [b, 0.066]], CLOTH, 0.01);
        solid([[b, 0.068], [c, 0.05]], WRAP, 0.02);
        solid([[c, 0.058]], DARK, 0.03);
    }
    for (const [a, b, c, d] of [legL, legR]) {
        solid([[a, 0.118], [b, 0.084]], CLOTH);
        solid([[b, 0.086], [c, 0.056]], WRAP, 0.01);
        solid([[c, 0.062], [d, 0.052]], DARK, 0.02);
    }
    // the sword across its back, hilt over the right shoulder
    const back = -0.17;
    const at = (t: number): V => add([0.2, -0.02, back], [-0.46, 0.66, 0], t);
    solid([[at(0), 0.026], [at(0.95), 0.03]], DARK, 0.04);
    solid([[at(0.97), 0.055], [at(1), 0.055]], ["#8a6a2c", "#e0b75a"], 0.05);
    solid([[at(1.02), 0.026], [at(1.36), 0.026]], RED, 0.05);

    // head, with the headband and eye slit drawn on whatever side of it shows
    const h = pose.head;
    const f = unit([0, -h[2], h[1]]);
    const R = 0.158;
    solid([[head, R]], CLOTH, 0.05);
    const headZ = turn(head)[2];
    const ring = (lat: number, from: number, to: number, width: number, colour: string) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width * s.size;
        ctx.lineCap = "butt";
        ctx.lineJoin = "round";
        ctx.beginPath();
        let pen = false;
        const wide = Math.sqrt(1 - lat * lat);
        for (let a = from; a <= to + 0.01; a += 7.5) {
            const n = add(add([Math.sin(a * RAD) * wide, 0, 0], f, Math.cos(a * RAD) * wide), h, lat);
            const seen = turn(n)[2] > -0.05;
            if (seen) {
                const p = see(turn(add(head, n, R * 0.98)), 0);
                if (pen) ctx.lineTo(p.x, p.y);
                else ctx.moveTo(p.x, p.y);
            }
            pen = seen;
        }
        ctx.stroke();
    };
    parts.push({
        z: headZ + 0.06,
        draw: () => {
            ring(-0.05, -62, 62, 0.075, "#2a1a18");
            ring(0.34, 0, 360, 0.062, RED[1]);
        },
    });

    // the headband's tails: blown sideways at rest, back at the viewer in flight
    const knot = turn(add(add(head, f, -R), h, R * 0.34));
    const blow = unit(lerp([-1, -0.28, 0.15], [0, 0.42, 1], s.wind));
    for (const side of [-1, 1]) {
        const STEPS = 14;
        const long = side < 0 ? 0.95 : 0.78;
        const mid = Array.from({ length: STEPS + 1 }, (_, i) => {
            const t = i / STEPS;
            const wave = Math.sin(t * 7 - time * (3.5 + 6 * s.wind) + side) * 0.11 * t;
            const spread = side * t * (0.06 + 0.3 * s.wind);
            return see(
                [knot[0] + blow[0] * t * long + (spread + wave) * s.wind, knot[1] + blow[1] * t * long + (spread + wave) * (1 - s.wind) + wave * 0.5 * s.wind, knot[2] + blow[2] * t * long],
                0.034 * (1 - t * 0.35),
            );
        });
        parts.push({
            z: headZ + (s.wind > 0.5 ? 0.6 : -0.1),
            draw: () => {
                const edge = (sign: number) =>
                    mid.map((p, i) => {
                        const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(STEPS, i + 1)]];
                        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                        return [p.x - ((b.y - a.y) / l) * p.r * sign, p.y + ((b.x - a.x) / l) * p.r * sign];
                    });
                ctx.beginPath();
                [...edge(1), ...edge(-1).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                ctx.closePath();
                ctx.fillStyle = side < 0 ? RED[1] : "#a8171d";
                ctx.fill();
            },
        });
    }

    parts.sort((a, b) => a.z - b.z).forEach((p) => p.draw());
}
