/** Saludo según la hora: buenos días (6 a 13), buenas tardes (13 a 20) y buenas noches (20 a 6). */
export function greeting(hour: number) {
  if (hour >= 6 && hour < 13) return 'Buenos días'
  if (hour >= 13 && hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}
