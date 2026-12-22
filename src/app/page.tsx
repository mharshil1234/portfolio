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
import { ChapterCard } from "@/components/story/ChapterCard";
import { RooftopGround } from "@/components/story/scenes";
import { chapterFor } from "@/data/content";

/** Brush dividers belong to the plain layout; in story mode chapter cards sit between sections instead. */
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
                <ChapterCard chapter={chapterFor("about")} />
                <About />
                <Divider />
                <ChapterCard chapter={chapterFor("skills")} />
                <Skills />
                <Divider flip />
                <ChapterCard chapter={chapterFor("clubs")} />
                <Clubs />
                <Divider />
                <ChapterCard chapter={chapterFor("projects")} />
                <Projects />
                <RooftopGround />
                <Divider flip />
                <ChapterCard chapter={chapterFor("contact")} />
                <Contact />
            </main>
            <Footer />
        </>
    );
}
