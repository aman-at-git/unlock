/**
 * Operator diagnostics for the browser console. One place for the prefix, so a
 * reader filtering the console can find every app-originated line with "[unlock]".
 */
const PREFIX = '[unlock]'

export const log = {
  warn: (...args: unknown[]) => console.warn(PREFIX, ...args),
  error: (...args: unknown[]) => console.error(PREFIX, ...args),
}
