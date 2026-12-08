export const profile = {
    name: "Harshil Maheshwari",
    firstName: "Harshil",
    lastName: "Maheshwari",
    role: "Full Stack Developer",
    tagline:
        "I build software that solves real problems. I like learning new tech, exploring ideas and turning them into projects people use.",
    about:
        "I build full stack web apps, from the database to the UI. Most recently I led Cookoff 11, a contest platform where a Go backend judged code for 500+ live participants. I like fast backends, clean frontends and shipping things people actually use.",
    photo: "/me2.jpeg",
    resume: "/resume",
    email: "mharshil1234@gmail.com",
};

export const socials = [
    { label: "GitHub", href: "https://github.com/mharshil1234", handle: "github.com/mharshil1234" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/harshil-maheshwari/", handle: "linkedin.com/in/harshil-maheshwari" },
    { label: "LeetCode", href: "https://leetcode.com/u/mharshil1234/", handle: "leetcode.com/u/mharshil1234" },
    { label: "Email", href: `mailto:${profile.email}`, handle: profile.email },
] as const;

export const skills = [
    { category: "Languages", items: ["Java", "C++", "JavaScript", "TypeScript", "Python", "Go"] },
    { category: "Frontend", items: ["React", "Next.js", "Vite", "Tailwind CSS", "HTML", "CSS"] },
    { category: "Backend", items: ["Node.js", "Express.js", "PostgreSQL", "MongoDB", "Redis", "Prisma", "Supabase"] },
    { category: "Tools & DevOps", items: ["Git", "Docker", "Linux", "Bash", "Vercel", "Cloudflare", "Google Cloud", "VS Code"] },
];

export type ProjectLink = { label: "Participant" | "Admin" | "Backend" | "GitHub" | "Live"; href: string };

export type Project = {
    name: string;
    subtitle: string;
    description: string;
    tech: string[];
    links: ProjectLink[];
    accent: string;
    /** Still being built: shows an "In progress" seal instead of "Complete". */
    inProgress?: boolean;
};

export const projects: Project[] = [
    {
        name: "Cookoff 11",
        subtitle: "Competitive Programming Platform",
        description:
            "Led development of the contest platform for 500+ live participants: a participant portal, an admin panel for running the contest, and an async Go + Judge0 backend that judges code and delivers verdicts in real time.",
        tech: ["Next.js", "TypeScript", "Go", "PostgreSQL", "Redis", "Docker"],
        links: [
            { label: "Participant", href: "https://github.com/CodeChefVIT/cookoff-portal-11.0" },
            { label: "Admin", href: "https://github.com/CodeChefVIT/cookoff-admin-11.0" },
            { label: "Backend", href: "https://github.com/CodeChefVIT/cookoff-11.0-be" },
        ],
        accent: "#fb923c",
    },
    {
        name: "CraveBuddy",
        subtitle: "Mood-Based Restaurant Discovery",
        description:
            "Restaurant discovery app that uses Gemini to turn free-text cravings into matching dishes, with real-time multiplayer Mood Rooms for group voting over Socket.IO.",
        tech: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Redis", "Socket.IO"],
        links: [{ label: "GitHub", href: "https://github.com/mharshil1234/crave-buddy" }],
        accent: "#22d3ee",
    },
    {
        name: "VCAP",
        subtitle: "VIT Capstone Project Platform",
        description:
            "Worked on the frontend of the platform VIT runs its capstone and course projects on, handling every stage from team formation through to final grading.",
        tech: ["Next.js", "React", "Tailwind CSS", "shadcn/ui", "TanStack Query", "Zustand"],
        links: [{ label: "Live", href: "https://vcap.vit.ac.in/" }],
        accent: "#34d399",
    },
    {
        name: "GitHub-Org-Tool",
        subtitle: "GitHub Organization Management",
        description:
            "GraphQL-based tool for managing GitHub organizations, with bulk member invitations and configurable custom scoring rules.",
        tech: ["Next.js", "React", "Tailwind CSS", "Supabase", "GraphQL", "GitHub Apps API"],
        links: [],
        inProgress: true,
        accent: "#f87171",
    },
];

export const clubs = [
    {
        name: "CodeChef-VIT",
        image: "/ccvit.png",
        description:
            "Competitive Programming & Web Development Member. Contribute to project cycles, and helped organize and judge a hackathon with 1,000+ participants.",
        period: "Jan 2026 - Present",
        website: "https://www.codechefvit.com/",
        github: "https://github.com/CodeChefVIT",
        linkedin: "https://www.linkedin.com/company/codechefvit/",
        accent: "#fb923c",
    },
    {
        name: "ACM-VIT",
        image: "/acmvit.png",
        description:
            "Competitive Programming Member. Helped organize coding competitions and workshops on campus.",
        period: "Jan 2026 - Present",
        website: "https://www.acmvit.in/",
        github: "https://github.com/ACM-VIT",
        linkedin: "https://www.linkedin.com/company/acmvit/",
        accent: "#22d3ee",
    },
];

export const navSections = [
    { id: "about", label: "About" },
    { id: "skills", label: "Skills" },
    { id: "clubs", label: "Clubs" },
    { id: "projects", label: "Projects" },
    { id: "contact", label: "Contact" },
] as const;

/**
 * Story mode: chapter title cards and narrator captions.
 * `lines` play on the title card before the chapter name; `narration` sits in a caption box inside the chapter.
 */
export type Chapter = {
    /** id of the section this chapter introduces */
    id: (typeof navSections)[number]["id"];
    kanji: string;
    numeral: string;
    title: string;
    lines: string[];
    narration: string;
};

export const chapters: Chapter[] = [
    {
        id: "about",
        kanji: "第一章",
        numeral: "Chapter I",
        title: "Origin",
        lines: ["Every shinobi has a story.", "This one is written in code."],
        narration:
            "It started at VIT, with a laptop and too many ideas. The lesson came early: the fastest way to master a craft is to ship something with it.",
    },
    {
        id: "skills",
        kanji: "第二章",
        numeral: "Chapter II",
        title: "Training",
        lines: ["A blade is only as sharp as its training."],
        narration:
            "Languages first, then frameworks, then the tools that keep it all running. Every technique earned in the dojo, pinned to the board one throw at a time.",
    },
    {
        id: "clubs",
        kanji: "第三章",
        numeral: "Chapter III",
        title: "The Clans",
        lines: ["No shinobi trains alone."],
        narration:
            "Two clans took Harshil in. Together they ran coding contests, workshops and a hackathon for more than 1,000 participants.",
    },
    {
        id: "projects",
        kanji: "第四章",
        numeral: "Chapter IV",
        title: "Missions",
        lines: ["Training means nothing until it is tested."],
        narration:
            "Then came the missions. The biggest: Cookoff 11, a contest platform judging code live for 500+ participants. Run along the rooftops to see them all.",
    },
    {
        id: "contact",
        kanji: "終章",
        numeral: "Epilogue",
        title: "The Next Mission",
        lines: ["The moon is up.", "The scrolls are written."],
        narration: "The night is quiet and the next mission has not been written yet. Maybe it is yours.",
    },
];

export const chapterFor = (id: Chapter["id"]) => chapters.find((c) => c.id === id)!;
