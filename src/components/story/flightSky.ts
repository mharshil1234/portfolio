/** The sky flown through in the journey: clouds, lanterns, branch lines and wind streaks in perspective, on one canvas. */
export type Drift = { x: number; y: number; z: number; w: number };

/** A glowing line through the world (a git branch), nearest point first, with commits along it. */
export type Rail = { colour: string; points: Point[]; commits: (Point & { big?: boolean })[] };
type Point = { x: number; y: number; z: number };

export type FlightView = {
    width: number;
    height: number;
    perspective: number;
    /** The camera, in the same pixels as the CSS 3D world: z grows as it flies in. */
    x: number;
    y: number;
    z: number;
    /** Tilt of the camera, in degrees. */
    roll: number;
    /** 0 hides the sky (before the leap), 1 shows it. */
    reveal: number;
    /** 0 to 1: how strongly the wind streaks show. */
    wind: number;
    /** Endless: things that pass the camera come round again in the distance. */
    loop?: boolean;
};

const FAR = 5600;
const STREAKS = 90;
const STREAK_DEPTH = 3600;

function sprite(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d");
    if (c) paint(c);
    return canvas;
}

export function createFlightSky(clouds: Drift[], lanterns: Drift[], rails: Rail[], rand: (i: number) => number) {
    // a few soft puffs overlapping, so a cloud has a shape instead of being one round blur
    const puffs = [0, 1, 2].map((kind) =>
        sprite(512, 220, (c) => {
            for (let i = 0; i < 30; i++) {
                const t = rand(kind * 40 + i);
                const r = 22 + rand(kind * 40 + i + 500) * 46;
                const x = 90 + t * 332;
                const y = 128 - Math.sin(t * Math.PI) * 44 * rand(kind * 40 + i + 700);
                const g = c.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
                g.addColorStop(0, "rgba(206,208,226,0.2)");
                g.addColorStop(0.55, "rgba(150,156,190,0.09)");
                g.addColorStop(1, "rgba(120,128,170,0)");
                c.fillStyle = g;
                c.fillRect(x - r, y - r, r * 2, r * 2);
            }
        }),
    );
    const lantern = sprite(200, 200, (c) => {
        const glow = c.createRadialGradient(100, 100, 0, 100, 100, 100);
        glow.addColorStop(0, "rgba(255,140,60,0.6)");
        glow.addColorStop(0.45, "rgba(255,110,40,0.17)");
        glow.addColorStop(1, "rgba(255,100,40,0)");
        c.fillStyle = glow;
        c.fillRect(0, 0, 200, 200);
        const body = c.createLinearGradient(0, 70, 0, 130);
        body.addColorStop(0, "#ffb765");
        body.addColorStop(0.5, "#ff7a35");
        body.addColorStop(1, "#c4261c");
        c.fillStyle = body;
        c.beginPath();
        c.ellipse(100, 100, 21, 28, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(90,14,10,0.45)";
        c.lineWidth = 1.5;
        for (const y of [84, 94, 104, 114]) {
            const half = 21 * Math.sqrt(1 - ((y - 100) / 28) ** 2);
            c.beginPath();
            c.moveTo(100 - half, y);
            c.quadraticCurveTo(100, y + 4, 100 + half, y);
            c.stroke();
        }
        c.fillStyle = "#1a0d0c";
        c.fillRect(89, 70, 22, 5);
        c.fillRect(89, 125, 22, 5);
    });
    const things = [
        ...clouds.map((d, i) => ({ ...d, image: puffs[i % 3], ratio: 220 / 512, near: 700 })),
        ...lanterns.map((d) => ({ ...d, image: lantern, ratio: 1, near: 260 })),
    ].sort((a, b) => a.z - b.z);

    return (ctx: CanvasRenderingContext2D, v: FlightView) => {
        if (v.reveal <= 0.001) return;
        ctx.save();
        ctx.translate(v.width / 2, v.height / 2);
        ctx.rotate((v.roll * Math.PI) / 180);
        const near = v.perspective * 0.9;
        const shown = v.loop
            ? things.map((t) => ({ ...t, z: ((((t.z + v.z - near) % (FAR + near)) + FAR + near) % (FAR + near)) - FAR - v.z })).sort((a, b) => a.z - b.z)
            : things;
        for (const t of shown) {
            const d = t.z + v.z;
            if (d < -FAR || d > v.perspective * 0.9) continue;
            const k = v.perspective / (v.perspective - d);
            // out of the distance, and thinning just before it reaches the camera
            const alpha = Math.min(1, (d + FAR) / 2200, (v.perspective * 0.9 - d) / t.near) * v.reveal;
            const w = t.w * k;
            const h = w * t.ratio;
            const x = (t.x - v.x) * k;
            const y = (t.y - v.y) * k;
            if (Math.abs(x) - w / 2 > v.width || Math.abs(y) - h / 2 > v.height) continue;
            ctx.globalAlpha = alpha;
            ctx.drawImage(t.image, x - w / 2, y - h / 2, w, h);
        }
        ctx.lineCap = "round";
        for (const rail of rails) {
            const see = (p: Point) => {
                const d = Math.min(p.z + v.z, v.perspective * 0.8);
                const k = v.perspective / (v.perspective - d);
                return { x: (p.x - v.x) * k, y: (p.y - v.y) * k, k, d };
            };
            ctx.strokeStyle = ctx.fillStyle = rail.colour;
            const seen = rail.points.map(see);
            for (let i = 1; i < seen.length; i++) {
                const [a, b] = [seen[i - 1], seen[i]];
                if (b.d < -FAR || b.d >= v.perspective * 0.8) continue;
                const alpha = Math.min(1, (b.d + FAR) / 2200) * v.reveal;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.globalAlpha = alpha * 0.16;
                ctx.lineWidth = 22 * b.k;
                ctx.stroke();
                ctx.globalAlpha = alpha;
                ctx.lineWidth = 5 * b.k;
                ctx.stroke();
            }
            for (const c of rail.commits) {
                const p = see(c);
                if (p.d < -FAR || p.d >= v.perspective * 0.8) continue;
                const r = (c.big ? 20 : 10) * p.k;
                ctx.globalAlpha = Math.min(1, (p.d + FAR) / 2200) * v.reveal;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, r, r * 0.6, 0, 0, Math.PI * 2);
                ctx.fillStyle = "#0b0a12";
                ctx.fill();
                ctx.lineWidth = 4 * p.k;
                ctx.stroke();
            }
        }
        if (v.wind > 0.01) {
            // streaks at fixed places in depth, each drawn from its tail to its head
            ctx.strokeStyle = "#dfe6ff";
            for (let i = 0; i < STREAKS; i++) {
                const a = rand(i + 900) * Math.PI * 2;
                const r = v.width * (0.2 + rand(i + 1000) * 0.5);
                const z = ((rand(i + 1100) * STREAK_DEPTH + v.z * 1.25) % STREAK_DEPTH) - STREAK_DEPTH + v.perspective * 0.8;
                const k0 = v.perspective / (v.perspective - z);
                const k1 = v.perspective / (v.perspective - z + 80 + 420 * v.wind);
                ctx.globalAlpha = Math.min(1, (z + STREAK_DEPTH - v.perspective * 0.8) / 900) * 0.42 * v.wind * v.reveal;
                ctx.lineWidth = Math.min(3, 0.9 * k0);
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * r * k1, Math.sin(a) * r * k1);
                ctx.lineTo(Math.cos(a) * r * k0, Math.sin(a) * r * k0);
                ctx.stroke();
            }
        }
        ctx.restore();
    };
}
