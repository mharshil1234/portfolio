import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Intro } from "@/components/ninja/Intro";
import { BrushDivider, InkDefs, ShurikenThrower } from "@/components/ui/ninja";
import { NinjaLeap } from "@/components/ninja/NinjaLeap";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Skills } from "@/components/sections/Skills";
import { Clubs } from "@/components/sections/Clubs";
import { Projects } from "@/components/sections/Projects";
import { Contact } from "@/components/sections/Contact";
import { QuietSky } from "@/components/story/QuietSky";
import { Sky } from "@/components/story/Sky";
import { RooftopGround } from "@/components/story/scenes";

/** Brush dividers belong to the plain layout; in story mode the ninja leaps from one section to the next instead. */
function Divider({ flip }: { flip?: boolean }) {
    return (
        <div className="classic-only">
            <BrushDivider flip={flip} />
        </div>
    );
}

export default function Home() {
    return (
        <>
            <QuietSky />
            <div className="ambient classic-only" aria-hidden />
            <Sky />
            <div className="grain" aria-hidden />
            <InkDefs />
            <ShurikenThrower />
            <Intro />
            <Navbar />
            <main className="relative z-10">
                <Hero />
                <NinjaLeap />
                <About />
                <Divider />
                <Skills />
                <Divider flip />
                <Clubs />
                <Divider />
                <Projects />
                <RooftopGround />
                <Divider flip />
                <Contact />
            </main>
            <Footer />
        </>
    );
}
