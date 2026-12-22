/**
 * Shared between Skills, which draws the two ninjas throwing at the board, and NinjaLeap, which brings the story's
 * ninja in to be the left one. `away`: it hasn't landed yet, so Skills leaves its place empty.
 */
export const sparring = { away: false, arm: 12 };

export const THROWER = { size: 92, yaw: 66, /** pixels from the ground under it to the bottom of its canvas */ ground: 10 };
