"use client";

import { useEffect, useRef } from "react";
import { useStoryMode } from "@/lib/story";
import { paintPines, paintRidges, paintSky } from "./paint";

/** The plain layout's backdrop: the story's twilight, painted once, dimmed and still, so what is on it reads easily. */
export function QuietSky() {
    const root = useRef<HTMLDivElement>(null);
    const story = useStoryMode();

    useEffect(() => {
        if (story) return;
        const [sky, ridges, pines] = root.current!.querySelectorAll("canvas");
        const [w, h] = [Math.min(1920, window.innerWidth), window.innerHeight];
        paintSky(sky, "twilight");
        paintRidges(ridges, w, Math.round(h * 0.4), { far: "#2a1d44", near: "#08070f", mist: "#5a3058", rim: "#c78ab0" });
        paintPines(pines, w, Math.round(h * 0.22), "#050509");
    }, [story]);

    return (
        <div ref={root} className="classic-only pointer-events-none fixed inset-0 z-0 h-lvh overflow-hidden opacity-55" aria-hidden>
            <canvas className="absolute inset-0 h-full w-full" />
            <canvas className="absolute inset-x-0 bottom-0 h-[40%] w-full" />
            <canvas className="absolute inset-x-0 bottom-0 h-[22%] w-full" />
        </div>
    );
}
