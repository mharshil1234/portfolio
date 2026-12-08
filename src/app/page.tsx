import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Intro } from "@/components/ninja/Intro";
import { BrushDivider, InkDefs, ShurikenThrower } from "@/components/ui/ninja";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Skills } from "@/components/sections/Skills";
import { Clubs } from "@/components/sections/Clubs";
import { Projects } from "@/components/sections/Projects";
import { Contact } from "@/components/sections/Contact";
import { Sky } from "@/components/story/Sky";
import { StoryMap } from "@/components/story/StoryMap";
import { ChapterCard } from "@/components/story/ChapterCard";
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
            <div className="ambient classic-only" aria-hidden />
            <Sky />
            <div className="grain" aria-hidden />
            <InkDefs />
            <ShurikenThrower />
            <Intro />
            <Navbar />
            <StoryMap />
            <main className="relative z-10">
                <Hero />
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
                <Divider flip />
                <ChapterCard chapter={chapterFor("contact")} />
                <Contact />
            </main>
            <Footer />
        </>
    );
}
