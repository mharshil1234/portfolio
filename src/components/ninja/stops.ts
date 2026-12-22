/**
 * The story has one ninja, but several things draw it: Skills, Journey and Missions each draw it while it is busy
 * there, and NinjaLeap draws it the rest of the time and carries it from one to the next. This is where they meet.
 *
 * `away`: it isn't there (yet, or any more), so that section leaves its place empty. The rest is how it stands there,
 * kept up to date by the section, in pixels from the middle of the section's screen, for NinjaLeap to land on exactly.
 */
export const stops = {
    training: { away: false, arm: 12 },
    path: { away: false, x: 0, y: 0, size: 120, yaw: 58 },
    missions: { away: false, x: 0, y: 0, size: 62, yaw: 72 },
    /**
     * On Contact's tower. `playing`: it comes there in 3D (rather than being drawn there all along), and `here`: it has
     * landed, so the letter's kunai can go to its hand (`.ninja-hand`).
     */
    tower: { playing: false, here: false },
};

/** The left training ninja. `ground`: pixels from the ground under it to the bottom of its canvas. */
export const THROWER = { size: 92, yaw: 66, ground: 10 };
/** On narrower screens it trains alone, crouched on the board's top edge, `inset` pixels in from the right. */
export const PERCH = { size: 84, yaw: -58, crouch: 0.9, inset: 110 };
/** The board waits on screen while they throw; the ninja leaves once the end of that wait is this far up the screen. */
export const LEAVES_AT = { beside: 0.5, perched: 0.9 };
