/**
 * Motion Lab access rule. The lab is a development tool:
 * - development / test: always available;
 * - production: only when MOTION_LAB=1 is set explicitly AND an admin is signed in.
 * @param {{ nodeEnv?: string, flag?: string, hasSession?: boolean }} context
 */
export function isMotionLabEnabled({ nodeEnv, flag, hasSession }) {
  if (nodeEnv !== "production") return true
  return flag === "1" && Boolean(hasSession)
}
