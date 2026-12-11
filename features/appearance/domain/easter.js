/**
 * Date of Easter Sunday in the Gregorian calendar (Western churches), as
 * observed in Côte d'Ivoire (Easter Monday is a public holiday there).
 *
 * Anonymous Gregorian algorithm ("Meeus/Jones/Butcher"), valid for every year
 * of the Gregorian calendar (1583 and later). Deterministic and tested against
 * published dates. The Orthodox (Julian) Easter is not computed here: an event
 * that needs it uses a date entered and validated each year.
 *
 * @param {number} year
 * @returns {{ year: number, month: number, day: number }}
 */
export function gregorianEaster(year) {
  if (!Number.isInteger(year) || year < 1583 || year > 4099) throw new RangeError("Année hors du calendrier grégorien pris en charge (1583–4099).");
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}
