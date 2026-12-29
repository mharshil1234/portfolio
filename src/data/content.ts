export const profile = {
    name: "Harshil Maheshwari",
    firstName: "Harshil",
    lastName: "Maheshwari",
    role: "Backend & Full Stack Developer",
    tagline:
        "I'm an IT student at VIT and a Go intern at StackGuard. I led Cookoff 11, a contest platform that judged code live for 500+ people.",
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

export const leetcode = {
    href: "https://leetcode.com/u/mharshil1234/",
    stats: [
        { value: "Knight", label: "LeetCode rank" },
        { value: "1860", label: "Contest rating" },
        { value: "500+", label: "Problems solved" },
    ],
};

export const skills = [
    { category: "Languages", items: ["Java", "C++", "JavaScript", "TypeScript", "Python", "Go"] },
    { category: "Frontend", items: ["React", "Next.js", "Vite", "Tailwind CSS", "HTML", "CSS"] },
    { category: "Backend", items: ["Node.js", "Express.js", "PostgreSQL", "MongoDB", "Redis", "Prisma", "Supabase"] },
    { category: "Tools & DevOps", items: ["Git", "Docker", "Linux", "Bash", "Vercel", "Cloudflare", "Google Cloud"] },
];

export type ProjectLink = { label: "Participant" | "Admin" | "Backend" | "GitHub" | "Live"; href: string };

export type Project = {
    name: string;
    subtitle: string;
    description: string;
    /** Hard results and engineering details, listed under the description. */
    highlights?: string[];
    tech: string[];
    links: ProjectLink[];
    accent: string;
    /** The little scene that acts out what it does (MissionDemo). */
    demo: "judge" | "cravings" | "pipeline" | "org";
    /** Still being built: shows an "In progress" seal instead of "Complete". */
    inProgress?: boolean;
};

export const projects: Project[] = [
    {
        name: "Cookoff 11",
        demo: "judge",
        subtitle: "Competitive Programming Platform",
        description:
            "Led development of the contest platform for 500+ live participants: a participant portal, an admin panel for running the contest, and an async Go + Judge0 backend.",
        highlights: [
            "99.83% request success across 15,600+ requests during the live contest",
            "Go workers with Asynq and Redis judge the code; Redis Pub/Sub delivers verdicts live",
            "PostgreSQL row locks and sliding-window rate limits keep it correct under load",
        ],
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
        demo: "cravings",
        subtitle: "Mood-Based Restaurant Discovery",
        description:
            "Restaurant discovery app that uses Gemini to turn free-text cravings into matching dishes, with real-time multiplayer Mood Rooms for group voting over Socket.IO.",
        tech: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Redis", "Socket.IO"],
        links: [{ label: "GitHub", href: "https://github.com/mharshil1234/crave-buddy" }],
        accent: "#22d3ee",
    },
    {
        name: "VCAP",
        demo: "pipeline",
        subtitle: "VIT Capstone Project Platform",
        description:
            "Worked on the frontend of the platform VIT runs its capstone and course projects on, handling every stage from team formation through to final grading.",
        tech: ["Next.js", "React", "Tailwind CSS", "shadcn/ui", "TanStack Query", "Zustand"],
        links: [{ label: "Live", href: "https://vcap.vit.ac.in/" }],
        accent: "#34d399",
    },
    {
        name: "GitHub-Org-Tool",
        demo: "org",
        subtitle: "GitHub Organization Management",
        description:
            "GraphQL-based tool for managing GitHub organizations, with bulk member invitations and configurable custom scoring rules.",
        tech: ["Next.js", "React", "Tailwind CSS", "Supabase", "GraphQL", "GitHub Apps API"],
        links: [],
        inProgress: true,
        accent: "#f87171",
    },
];

export type Club = {
    name: string;
    role: string;
    /** Logo shown on the crest; without one the crest shows `initials`. */
    image?: string;
    initials: string;
    description: string;
    /** What was done there: the Journey chapter flies these in as cards. */
    highlights: string[];
    period: string;
    /** First month there, when `period` only gives the year. */
    since?: string;
    /** Its branch in the journey's git graph; the oldest entry is main. */
    branch: string;
    /** The command that would have started it. */
    git: string;
    website?: string;
    github?: string;
    linkedin?: string;
    accent: string;
};

/**
 * Newest first. In story mode the Journey chapter opens on the first (the present) and flies back in time
 * to the last (where it began), landing on each one. The same order draws the git graph: the last is main.
 */
export const clubs: Club[] = [
    {
        name: "StackGuard",
        role: "Golang Engineer Intern",
        image: "/stackguard.svg",
        initials: "SG",
        description:
            "Golang Engineer Intern at StackGuard, a remediation-first security platform for non-human identities: API keys, tokens, service accounts and secrets.",
        highlights: [
            "Writing Go on the backend of StackGuard's non-human identity security platform",
            "Built end-to-end SaaS integrations that bring each provider's NHIs and secrets into view",
            "Integrated secret vaults across AWS, Azure, GCP and HashiCorp to secure NHI credentials at the source",
        ],
        period: "Dec 2026 - Present",
        branch: "stackguard",
        git: "git switch -c stackguard",
        website: "https://www.stackguard.io/",
        linkedin: "https://www.linkedin.com/company/stackguard/",
        // a lighter shade of the brand's deep purple (#44087d), which is too dark to read on the night sky
        accent: "#a066e8",
    },
    {
        name: "CodeChef-VIT",
        role: "Competitive Programming & Web Development Member",
        image: "/ccvit.png",
        initials: "CC",
        description:
            "Competitive Programming & Web Development Member. Contribute to project cycles, and helped organize and judge a hackathon with 1,000+ participants.",
        highlights: [
            "Led the Cookoff 11 contest platform for 500+ live participants",
            "Helped organize and judge a hackathon with 1,000+ participants",
            "Contribute to the club's project cycles",
        ],
        period: "Jan 2026 - Present",
        branch: "codechef-vit",
        git: "git switch -c codechef-vit",
        website: "https://www.codechefvit.com/",
        github: "https://github.com/CodeChefVIT",
        linkedin: "https://www.linkedin.com/company/codechefvit/",
        accent: "#fb923c",
    },
    {
        name: "VIT Vellore",
        role: "B.Tech in Information Technology",
        image: "/vit.svg",
        initials: "VIT",
        description: "B.Tech in Information Technology at Vellore Institute of Technology.",
        highlights: [
            "Joined Vellore Institute of Technology in 2025",
            "Studying Information Technology, class of 2029",
            "The main branch: everything else here forks from it",
        ],
        period: "2025 - 2029",
        since: "Jul 2025",
        branch: "main",
        git: "git init",
        website: "https://vit.ac.in/",
        accent: "#38bdf8",
    },
];

/** First month of a club, as a running month count (from `since`, or its `period`, e.g. "Jan 2026 - Present"). */
export function clubStart(club: Club) {
    const [mon, year] = (club.since ?? club.period.split(" - ")[0]).split(" ");
    return Number(year) * 12 + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(mon);
}

export const navSections = [
    { id: "about", label: "About" },
    { id: "skills", label: "Skills" },
    { id: "clubs", label: "Journey" },
    { id: "projects", label: "Projects" },
    { id: "contact", label: "Contact" },
] as const;

/**
 * Story mode: chapter title cards and narrator captions.
 * `lines` play on the title card before the chapter name.
 */
export type Chapter = {
    /** id of the section this chapter introduces */
    id: (typeof navSections)[number]["id"];
    kanji: string;
    numeral: string;
    title: string;
    lines: string[];
};

export const chapters: Chapter[] = [
    {
        id: "about",
        kanji: "第一章",
        numeral: "Chapter I",
        title: "The Ninja",
        lines: ["Every shinobi has a story.", "This one is written in code."],
    },
    {
        id: "skills",
        kanji: "第二章",
        numeral: "Chapter II",
        title: "Training",
        lines: ["A blade is only as sharp as its training."],
    },
    {
        id: "clubs",
        kanji: "第三章",
        numeral: "Chapter III",
        title: "The Path",
        lines: ["Every path is walked forward.", "Tonight, walk it back."],
    },
    {
        id: "projects",
        kanji: "第四章",
        numeral: "Chapter IV",
        title: "Battles",
        lines: ["Training means nothing until it is tested."],
    },
    {
        id: "contact",
        kanji: "終章",
        numeral: "Epilogue",
        title: "The Next Mission",
        lines: ["The moon is up.", "The scrolls are written."],
    },
];

export const chapterFor = (id: Chapter["id"]) => chapters.find((c) => c.id === id)!;
