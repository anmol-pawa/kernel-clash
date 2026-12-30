/**
 * Adds properties that are computed on first read, then kept. Pixel art is drawn
 * by code; building every grid when its module loaded cost seconds on a phone,
 * most of it for art the screen never showed.
 */
export function lazy<T extends object, M extends Record<string, () => unknown>>(base: T, makers: M): T & { [K in keyof M]: ReturnType<M[K]> } {
  for (const [key, make] of Object.entries(makers)) {
    let made: { value: unknown } | null = null;
    Object.defineProperty(base, key, { enumerable: true, get: () => (made ??= { value: make() }).value });
  }
  return base as T & { [K in keyof M]: ReturnType<M[K]> };
}
