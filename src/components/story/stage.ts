import { gsap } from "@/lib/gsap";

/** Deterministic pseudo-random in [0, 1), so everything scattered lands in the same place every time. */
export const rand = (i: number) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

/** Calls `draw` every frame, but only while `el` is on screen. Returns a cleanup. */
export function whileOnScreen(el: Element, draw: (time: number) => void) {
    let visible = false;
    const watch = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
    });
    watch.observe(el);
    const tick = (time: number) => {
        if (visible) draw(time);
    };
    gsap.ticker.add(tick);
    return () => {
        gsap.ticker.remove(tick);
        watch.disconnect();
    };
}

/**
 * Clears a canvas and readies it for a frame: sized to its box (at up to `maxRatio` device pixels per pixel),
 * with the origin in its middle.
 */
export function beginFrame(canvas: HTMLCanvasElement, maxRatio = 2) {
    const ctx = canvas.getContext("2d")!;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const ratio = Math.min(maxRatio, window.devicePixelRatio || 1);
    const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
    if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, pw, ph);
    ctx.setTransform(ratio, 0, 0, ratio, pw / 2, ph / 2);
    return { ctx, w, h };
}
