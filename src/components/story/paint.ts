import { rand } from "./stage";

/*
 * The story's world, painted: skies, mountains, the moon and clouds. Each is drawn once onto a canvas; after that the
 * page only moves and fades them, so they cost nothing while scrolling.
 */

type RGB = readonly [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = ([r, g, b]: RGB, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

/* Value noise from a table, and several octaves of it */
const GRID = 256;
let table: Float32Array | undefined;
const noise = (x: number, y: number) => {
    table ??= Float32Array.from({ length: GRID * GRID }, (_, i) => rand(i + 5000));
    const [xi, yi] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - xi, y - yi];
    const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
    const [x0, x1] = [xi & 255, (xi + 1) & 255];
    const [y0, y1] = [(yi & 255) * GRID, ((yi + 1) & 255) * GRID];
    const top = table[y0 + x0] + (table[y0 + x1] - table[y0 + x0]) * u;
    const low = table[y1 + x0] + (table[y1 + x1] - table[y1 + x0]) * u;
    return top + (low - top) * v;
};
const fbm = (x: number, y: number, octaves: number) => {
    let [sum, amp, all] = [0, 0.5, 0];
    for (let i = 0; i < octaves; i++) {
        sum += noise(x, y) * amp;
        all += amp;
        amp *= 0.5;
        x = x * 2.03 + 17.3;
        y = y * 2.03 + 9.1;
    }
    return sum / all;
};

/** Sizes `canvas` and fills it pixel by pixel. */
function fill(canvas: HTMLCanvasElement, w: number, h: number, pixel: (x: number, y: number) => readonly [number, number, number, number]) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const image = ctx.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) {
        for (let x = 0; x < w; x++, i += 4) {
            const [r, g, b, a] = pixel(x, y);
            // (a little dither, so the dark gradients don't band)
            const d = rand(i) * 1.6 - 0.8;
            image.data[i] = r + d;
            image.data[i + 1] = g + d;
            image.data[i + 2] = b + d;
            image.data[i + 3] = a * 255;
        }
    }
    ctx.putImageData(image, 0, 0);
}

/** One time of night: the sky from top to horizon, and its clouds in shadow and in light. */
type Mood = { sky: string[]; shade: string; light: string; cover: number; milky?: boolean };
export const MOODS = {
    dusk: { sky: ["#070512", "#1b0d26", "#4a1730", "#92302c", "#d9682f"], shade: "#1c0d20", light: "#e8683a", cover: 0.5 },
    twilight: { sky: ["#04041a", "#0e0c33", "#2a1650", "#542560", "#8a3a5c"], shade: "#120d2c", light: "#a3508c", cover: 0.47 },
    night: { sky: ["#01030d", "#040c26", "#08183f", "#0f2a57", "#1c4570"], shade: "#050b20", light: "#3f6ea6", cover: 0.55, milky: true },
    moonlit: { sky: ["#02060f", "#06142a", "#0c2742", "#173f5a", "#2c6274"], shade: "#061222", light: "#86b3c4", cover: 0.5 },
} satisfies Record<string, Mood>;
export type MoodName = keyof typeof MOODS;

export function paintSky(canvas: HTMLCanvasElement, name: MoodName) {
    const mood: Mood = MOODS[name];
    const [w, h] = [560, 315];
    const stops = mood.sky.map(rgb);
    const [shade, light] = [rgb(mood.shade), rgb(mood.light)];
    const haze: RGB = [150, 165, 220];
    const seed = name.length * 13.7;
    fill(canvas, w, h, (px, py) => {
        const [x, y] = [px / w, py / h];
        // the horizon sits behind the mountains, about four fifths down
        const t = Math.min(0.9999, (y / 0.84) ** 1.25) * (stops.length - 1);
        let c = mix(stops[Math.floor(t)], stops[Math.min(stops.length - 1, Math.floor(t) + 1)], t % 1);
        if (mood.milky) {
            // a band of star dust across the sky, with dark lanes in it
            const off = y - 0.62 + x * 0.62;
            const band = Math.exp(-((off / 0.17) ** 2));
            const dust = fbm(x * 7 + 3, y * 5, 5);
            c = mix(c, haze, band * smooth(0.36, 0.78, dust) * 0.42 * smooth(0.8, 0.35, y));
        }
        // long clouds, thinner overhead, their undersides catching what light is left at the horizon
        const warp = fbm(x * 2.4 + seed, y * 5, 3);
        const d = fbm(x * 2.6 + warp * 1.4 + seed, y * 9 + warp * 2.2, 5);
        const body = smooth(mood.cover, mood.cover + 0.24, d) * smooth(0.02, 0.4, y);
        const under = fbm(x * 2.6 + warp * 1.4 + seed, y * 9 + warp * 2.2 + 0.35, 4);
        const lit = smooth(-0.02, 0.16, d - under + 0.03) * smooth(0.12, 0.75, y);
        c = mix(c, mix(shade, light, lit * 0.85), body * 0.72);
        return [c[0], c[1], c[2], 1];
    });
}

/** Stars in their colours, a few of them bright enough to flare. */
export function paintStars(canvas: HTMLCanvasElement, w: number, h: number) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const tints: RGB[] = [[255, 255, 255], [190, 210, 255], [255, 226, 190]];
    const count = Math.round((w * h) / 2600);
    for (let i = 0; i < count; i++) {
        const [x, y] = [rand(i + 1300) * w, rand(i + 2900) ** 1.3 * h * 0.8];
        const size = rand(i + 4100) ** 9;
        const tint = tints[i % 3];
        ctx.globalAlpha = 0.18 + rand(i + 700) * 0.5 + size * 0.3;
        ctx.fillStyle = css(tint);
        ctx.beginPath();
        ctx.arc(x, y, 0.4 + size * 1.1, 0, Math.PI * 2);
        ctx.fill();
        if (size > 0.86) {
            const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
            g.addColorStop(0, css(tint, 0.38));
            g.addColorStop(1, css(tint, 0));
            ctx.fillStyle = g;
            ctx.fillRect(x - 9, y - 9, 18, 18);
        }
    }
}

/** How high a ridge stands at `x` (0 to 1 across), as a share of the canvas. */
const ridge = (x: number, seed: number, rough: number) => {
    const sharp = 1 - Math.abs(fbm(x * rough + seed, seed * 3.1, 5) * 2 - 1);
    return 0.55 * sharp + 0.45 * fbm(x * rough * 0.6 + seed * 2, 4.4, 4);
};

/**
 * Ranges behind ranges: each nearer one darker, its foot lost in the mist that lies between them. Solid from the
 * nearest crest down, so the moon can rise from behind.
 */
export function paintRidges(canvas: HTMLCanvasElement, w: number, h: number, colours: { far: string; near: string; mist: string; rim: string }) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const [far, near, mist, rim] = [colours.far, colours.near, colours.mist, colours.rim].map(rgb);
    const LAYERS = 4;
    for (let l = 0; l < LAYERS; l++) {
        const t = l / (LAYERS - 1);
        const crest = (x: number) => h * (0.62 + t * 0.26 - ridge(x / w, 3.3 + l * 7.7, 3.2 + l * 1.7) * (0.72 - t * 0.3));
        const path = new Path2D();
        path.moveTo(0, crest(0));
        for (let x = 2; x <= w + 2; x += 2) path.lineTo(x, crest(x));
        const line = new Path2D(path);
        path.lineTo(w + 2, h);
        path.lineTo(0, h);
        const top = h * (0.12 + t * 0.35);
        const g = ctx.createLinearGradient(0, top, 0, h * (0.72 + t * 0.28));
        const body = mix(far, near, t);
        g.addColorStop(0, css(body));
        g.addColorStop(1, css(mix(body, mist, 0.62 * (1 - t * 0.75))));
        ctx.fillStyle = g;
        ctx.fill(path);
        ctx.strokeStyle = css(rim, 0.34 * (1 - t * 0.7));
        ctx.lineWidth = 1.2;
        ctx.stroke(line);
    }
}

/** The nearest hill, black, with pines standing along it. */
export function paintPines(canvas: HTMLCanvasElement, w: number, h: number, colour: string) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = colour;
    const ground = (x: number) => h * (0.74 - 0.2 * fbm((x / w) * 3.2 + 8, 2.2, 3) - 0.16 * Math.abs((x / w) * 2 - 1) ** 2);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4) ctx.lineTo(x, ground(x));
    ctx.lineTo(w + 4, h);
    ctx.fill();
    const trees = Math.round(w / 13);
    for (let i = 0; i < trees; i++) {
        const x = ((i + rand(i + 60)) / trees) * w;
        // in stands, thicker toward the sides, with clearings between
        const edge = Math.abs((x / w) * 2 - 1);
        if (fbm((x / w) * 9, 6.6, 2) + edge * 0.3 < 0.56) continue;
        const tall = h * (0.12 + rand(i + 160) * 0.16 + edge * 0.12);
        const y = ground(x) + 4;
        const tiers = 6;
        ctx.beginPath();
        ctx.moveTo(x, y - tall);
        for (const side of [1, -1]) {
            for (let k = 0; k < tiers; k++) {
                const s = side > 0 ? k : tiers - 1 - k;
                const reach = tall * 0.2 * ((s + 1) / tiers) * (0.8 + rand(i * 7 + s) * 0.4);
                const at = y - tall + (tall * (s + 1)) / tiers;
                const [out, tuck] = [[x + side * reach, at], [x + side * reach * 0.42, at - tall * 0.035]];
                for (const [px, py] of side > 0 ? [out, tuck] : [tuck, out]) ctx.lineTo(px, py);
            }
        }
        ctx.fill();
    }
}

/** The full moon: seas, craters with lit rims, and the ball's own shading. */
export function paintMoon(canvas: HTMLCanvasElement) {
    const n = 560;
    const craters = Array.from({ length: 46 }, (_, i) => {
        const [a, r] = [rand(i + 20) * Math.PI * 2, Math.sqrt(rand(i + 90)) * 0.9];
        return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: 0.018 + rand(i + 240) ** 4 * 0.12 };
    });
    const [pale, sea, edge]: RGB[] = [[255, 248, 228], [205, 192, 166], [222, 200, 162]];
    fill(canvas, n, n, (px, py) => {
        const [x, y] = [(px / n) * 2 - 1, (py / n) * 2 - 1];
        const r = Math.hypot(x, y);
        if (r > 1) return [edge[0], edge[1], edge[2], 0];
        // (seen on a ball: the pattern crowds together toward the rim)
        const z = Math.sqrt(1 - r * r);
        const [u, v] = [x / (0.55 + z * 0.45), y / (0.55 + z * 0.45)];
        const seas = smooth(0.47, 0.64, fbm(u * 1.7 + 5.2, v * 1.7 + 1.4, 5));
        let c = mix(pale, sea, seas * 0.7);
        let shine = (fbm(u * 9, v * 9, 4) - 0.5) * 0.22;
        for (const k of craters) {
            const [dx, dy] = [u - k.x, v - k.y];
            const d = Math.hypot(dx, dy) / k.r;
            if (d > 1.5) continue;
            const slope = (dx + dy) / (k.r * 1.5);
            shine += d < 1 ? slope * 0.16 * smooth(0.2, 0.9, d) - 0.05 : -slope * 0.07 * (1.5 - d);
        }
        c = mix(c, edge, smooth(0.6, 1, r) * 0.5);
        const lit = (1.04 + shine * 0.8) * (0.88 + 0.12 * z);
        return [Math.min(255, c[0] * lit), Math.min(255, c[1] * lit), Math.min(255, c[2] * lit), smooth(1, 0.985, r)];
    });
}

let clouds: HTMLCanvasElement[] | undefined;
/** Three drifting clouds, torn at the edges and lit from above. (Shared: painted the first time they are needed.) */
export const cloudSprites = () =>
    (clouds ??= [0, 1, 2].map((kind) => {
        const canvas = document.createElement("canvas");
        const [w, h] = [512, 220];
        const [top, low]: RGB[] = [[214, 220, 240], [96, 106, 150]];
        fill(canvas, w, h, (px, py) => {
            const [x, y] = [(px / w) * 2 - 1, (py / h) * 2 - 1];
            const warp = fbm(x * 2 + kind * 9, y * 2, 3) - 0.5;
            const d = fbm(x * 2.6 + warp * 1.6 + kind * 21, y * 2.4 + warp + kind * 5, 6);
            const shape = 1 - Math.hypot(x * 1.04, y * (y > 0 ? 1.5 : 1.12));
            const a = smooth(0.3, 0.95, d * 1.25 + shape * 0.4) * smooth(0, 0.75, shape);
            const c = mix(top, low, smooth(-0.6, 0.5, y + (d - 0.5) * 1.2));
            return [c[0], c[1], c[2], a * 0.62];
        });
        return canvas;
    }));
