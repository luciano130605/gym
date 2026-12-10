export const haptic = (ms: number | number[] = 8) => {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* sin vibración */
  }
}
