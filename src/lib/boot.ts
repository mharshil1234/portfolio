/**
 * Scripts that run before first paint, plus the names they share with the client code.
 * The root layout (a server component) imports this, so it must not be a "use client" file:
 * a string exported from a client module reaches the server as a reference, not as text.
 */
export const INTRO_DONE_CLASS = "intro-skip";
export const INTRO_SEEN_KEY = "intro-seen";
export const STORY_OFF_CLASS = "story-off";
export const STORY_KEY = "story-mode";

/** Skip the intro if already seen this session or motion is reduced; apply a saved "skip the story" choice. */
export const bootScript =
    `try{if(sessionStorage.getItem('${INTRO_SEEN_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('${INTRO_DONE_CLASS}')}catch(e){}` +
    `try{if(localStorage.getItem('${STORY_KEY}')==='off')document.documentElement.classList.add('${STORY_OFF_CLASS}')}catch(e){}`;
