/** Where the reader is in the last article on the page. Lengths are in pixels. */
type Reading = {
  /** How much of the article has come into view, from 0 to 1. */
  read: number;
  /** What is left below the window. */
  left: number;
  /** The height of the window. */
  view: number;
  /** How fast the page moves down, a second. */
  speed: number;
};

const READ = 0.7;
const SCREENS_AHEAD = 2;
const SECONDS_AHEAD = 1.5;

/**
 * Whether to fetch the next article now. A share alone is too late in a short article or for someone
 * who scrolls fast, so the end must also be two screens and a second and a half away.
 */
export function isNextDue({ read, left, view, speed }: Reading) {
  return read >= READ || left <= Math.max(SCREENS_AHEAD * view, SECONDS_AHEAD * speed);
}
