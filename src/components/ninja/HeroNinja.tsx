"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { PALE } from "@/components/story/ninja3d";
import { beginFrame, whileOnScreen } from "@/components/story/stage";
import { createScene, finalFrame } from "./ninjaScene";

/** `away`: the ninja has leapt off (see NinjaLeap, which draws it from there), leaving the broken ground behind. */
export const heroView = { away: false };

/** The intro's last frame, held at night: the ninja kneeling at its white-hot sword, in 3D. */
export function HeroNinja() {
    const ref = useRef<HTMLCanvasElement>(null);

    useGSAP(() => {
        const canvas = ref.current!;
        const scene = createScene({ ninja: PALE, ink: "#ece6da", gate: ["#97161a", "#d8402c", "#3f080c"], crack: "#ff7a1a" });
        const draw = (time: number) => {
            const { ctx, w, h } = beginFrame(canvas);
            const s = finalFrame(w >= 768);
            s.away = heroView.away;
            scene(ctx, w, h, s, time);
        };
        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => whileOnScreen(canvas, draw));
        mm.add("(prefers-reduced-motion: reduce)", () => {
            const still = new ResizeObserver(() => draw(1));
            still.observe(canvas);
            return () => still.disconnect();
        });
        return () => mm.revert();
    });

    return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}
