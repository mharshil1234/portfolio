"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { PALE } from "@/components/story/ninja3d";
import { beginFrame, whileOnScreen } from "@/components/story/stage";
import { createScene, finalFrame } from "./ninjaScene";

/** What the hero does to its ninja: how far the camera has pulled back (0 to 1), the blade's heat, and the pointer's lean (-0.5 to 0.5). */
export const heroView = { pull: 0, heat: 1, leanX: 0, leanY: 0 };

/** The intro's last frame, held at night: the ninja kneeling at its white-hot sword, in 3D. */
export function HeroNinja() {
    const ref = useRef<HTMLCanvasElement>(null);

    useGSAP(() => {
        const canvas = ref.current!;
        const scene = createScene({ ninja: PALE, ink: "#ece6da", gate: ["#97161a", "#d8402c", "#3f080c"], crack: "#ff7a1a" });
        const draw = (time: number) => {
            const { ctx, w, h } = beginFrame(canvas);
            const s = finalFrame(w >= 768);
            s.ninja.sword.heat = heroView.heat;
            s.embers = heroView.heat;
            s.ninja.yaw += heroView.leanX * 26;
            s.cam.az = heroView.leanX * -30;
            s.cam.el += heroView.leanY * 12 + heroView.pull * 16;
            s.cam.dist *= 1 + heroView.pull * 5;
            s.cam.oy -= heroView.pull * 0.12;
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
