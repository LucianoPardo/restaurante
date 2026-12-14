// Fecha de hoy como "AAAA-MM-DD".
// Con timeZone (ej. "America/Argentina/Buenos_Aires" o "Europe/Madrid") se calcula en la
// hora del restaurante; sin él, en la del servidor. Importa si el servidor está en otra
// zona: en un servidor en UTC ya es "mañana" desde las 21:00 de un país en UTC-3.
export function today(timeZone?: string): string {
  return new Date().toLocaleDateString('en-CA', { timeZone });
}
