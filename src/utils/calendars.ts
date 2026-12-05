import { GregorianDate, HijriDate, ImperialDate, JalaliDate, Language } from '../types/calendar';
import {
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  GREGORIAN_MONTHS_SHORT_EN,
  HIJRI_MONTHS_EN,
  HIJRI_MONTHS_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_FA_FULL,
} from '../i18n/translations';

export const IMPERIAL_YEAR_OFFSET = 1180;

// Exact Borkowski Jalali-Gregorian conversion algorithm (valid 1178..1600+ SH)
const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
  1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
];

function div(a: number, b: number): number {
  return ~~(a / b);
}

function mod(a: number, b: number): number {
  return a - ~~(a / b) * b;
}

function jalCal(jy: number, withoutLeap = false) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  let leap = 0;

  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (withoutLeap) return { leap: 0, gy, march };

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

export function isLeapJalaaliYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

// Imperial (Shahanshahi) calendar helpers (exact correspondence with Solar Hijri + 1180)
export function jalaliToImperial(jy: number, jm: number, jd: number): ImperialDate {
  return { iy: jy + IMPERIAL_YEAR_OFFSET, im: jm, id: jd };
}

export function imperialToJalali(iy: number, im: number, id: number): JalaliDate {
  return { jy: iy - IMPERIAL_YEAR_OFFSET, jm: im, jd: id };
}

export function isLeapImperialYear(iy: number): boolean {
  return isLeapJalaaliYear(iy - IMPERIAL_YEAR_OFFSET);
}

export function imperialMonthLength(iy: number, im: number): number {
  return jalaaliMonthLength(iy - IMPERIAL_YEAR_OFFSET, im);
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): GregorianDate {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy, false);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm = 0;
  let jd = 0;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function toJalaali(gy: number, gm: number, gd: number): JalaliDate {
  return d2j(g2d(gy, gm, gd));
}

export function toGregorian(jy: number, jm: number, jd: number): GregorianDate {
  return d2g(j2d(jy, jm, jd));
}

export function toIsoDate(gy: number, gm: number, gd: number): string {
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function parseIsoDate(iso: string): GregorianDate {
  const [y, m, d] = iso.split('-').map(Number);
  return { gy: y, gm: m, gd: d };
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const safeMonth = Math.min(12, Math.max(1, jm));
  const safeDay = Math.min(jalaaliMonthLength(jy, safeMonth), Math.max(1, jd));
  const g = toGregorian(jy, safeMonth, safeDay);
  return toIsoDate(g.gy, g.gm, g.gd);
}

export function isoToJalali(iso: string): JalaliDate {
  const { gy, gm, gd } = parseIsoDate(iso);
  return toJalaali(gy, gm, gd);
}

export function isoToImperial(iso: string): ImperialDate {
  const j = isoToJalali(iso);
  return jalaliToImperial(j.jy, j.jm, j.jd);
}

export function imperialToIso(iy: number, im: number, id: number): string {
  const j = imperialToJalali(iy, im, id);
  return jalaliToIso(j.jy, j.jm, j.jd);
}

export function addDaysIso(iso: string, days: number): string {
  const { gy, gm, gd } = parseIsoDate(iso);
  const dt = new Date(Date.UTC(gy, gm - 1, gd + days));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function getTodayIso(timeZone?: string): string {
  const now = new Date();
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(now);
      const y = parts.find((p) => p.type === 'year')?.value;
      const m = parts.find((p) => p.type === 'month')?.value;
      const d = parts.find((p) => p.type === 'day')?.value;
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      // fallback below
    }
  }
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// Weekday index where Saturday = 0, Sunday = 1, ..., Friday = 6
export function getPersianWeekdayIndex(iso: string): number {
  const { gy, gm, gd } = parseIsoDate(iso);
  const jsDay = new Date(Date.UTC(gy, gm - 1, gd)).getUTCDay(); // 0 Sun .. 6 Sat
  return (jsDay + 1) % 7;
}

// Hijri Qamari (Umm al-Qura via Intl with tabular fallback)
const hijriFormatter = (() => {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return null;
  }
})();

export function isoToHijri(iso: string): HijriDate {
  const { gy, gm, gd } = parseIsoDate(iso);
  if (hijriFormatter) {
    try {
      const parts = hijriFormatter.formatToParts(new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0)));
      const hy = Number(parts.find((p) => p.type === 'year')?.value);
      const hm = Number(parts.find((p) => p.type === 'month')?.value);
      const hd = Number(parts.find((p) => p.type === 'day')?.value);
      if (hy && hm && hd) return { hy, hm, hd };
    } catch {
      // fallback below
    }
  }
  // Tabular Islamic calendar fallback
  const jdn = g2d(gy, gm, gd);
  const l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hm = Math.floor((24 * l3) / 709);
  const hd = l3 - Math.floor((709 * hm) / 24);
  const hy = 30 * n + j - 30;
  return { hy, hm, hd };
}

export function formatJalaliFull(iso: string, lang: Language): string {
  const j = isoToJalali(iso);
  const wd = getPersianWeekdayIndex(iso);
  if (lang === 'fa') {
    return `${WEEKDAYS_FA_FULL[wd]}، ${localizeDigits(j.jd, 'fa')} ${JALALI_MONTHS_FA[j.jm - 1]} ${localizeDigits(j.jy, 'fa')}`;
  }
  return `${WEEKDAYS_EN_FULL[wd]}, ${j.jd} ${JALALI_MONTHS_EN[j.jm - 1]} ${j.jy}`;
}

export function formatJalaliShort(iso: string, lang: Language): string {
  const j = isoToJalali(iso);
  if (lang === 'fa') {
    return `${localizeDigits(j.jd, 'fa')} ${JALALI_MONTHS_FA[j.jm - 1]}`;
  }
  return `${j.jd} ${JALALI_MONTHS_EN[j.jm - 1]}`;
}

export function formatImperialFull(iso: string, lang: Language): string {
  const imp = isoToImperial(iso);
  if (lang === 'fa') {
    return `${localizeDigits(imp.id, 'fa')} ${JALALI_MONTHS_FA[imp.im - 1]} ${localizeDigits(imp.iy, 'fa')} شاهنشاهی`;
  }
  return `${imp.id} ${JALALI_MONTHS_EN[imp.im - 1]} ${imp.iy} Imperial`;
}

export function formatImperialCompact(iso: string, lang: Language): string {
  const imp = isoToImperial(iso);
  if (lang === 'fa') {
    return `${localizeDigits(imp.id, 'fa')} ${JALALI_MONTHS_FA[imp.im - 1]} ${localizeDigits(imp.iy, 'fa')}`;
  }
  return `${imp.id} ${JALALI_MONTHS_EN[imp.im - 1]} ${imp.iy}`;
}

export function formatGregorianFull(iso: string, lang: Language): string {
  const { gy, gm, gd } = parseIsoDate(iso);
  if (lang === 'fa') {
    return `${localizeDigits(gd, 'fa')} ${GREGORIAN_MONTHS_FA[gm - 1]} ${localizeDigits(gy, 'fa')}`;
  }
  return `${GREGORIAN_MONTHS_EN[gm - 1]} ${gd}, ${gy}`;
}

export function formatGregorianCompact(iso: string, lang: Language): string {
  const { gm, gd } = parseIsoDate(iso);
  if (lang === 'fa') {
    return `${localizeDigits(gd, 'fa')} ${GREGORIAN_MONTHS_FA[gm - 1]}`;
  }
  return `${GREGORIAN_MONTHS_SHORT_EN[gm - 1]} ${gd}`;
}

export function formatHijriFull(iso: string, lang: Language): string {
  const h = isoToHijri(iso);
  if (lang === 'fa') {
    return `${localizeDigits(h.hd, 'fa')} ${HIJRI_MONTHS_FA[h.hm - 1]} ${localizeDigits(h.hy, 'fa')}`;
  }
  return `${h.hd} ${HIJRI_MONTHS_EN[h.hm - 1]} ${h.hy}`;
}

export function formatHijriCompact(iso: string, lang: Language): string {
  const h = isoToHijri(iso);
  if (lang === 'fa') {
    return `${localizeDigits(h.hd, 'fa')} ${HIJRI_MONTHS_FA[h.hm - 1]}`;
  }
  return `${h.hd} ${HIJRI_MONTHS_EN[h.hm - 1]}`;
}

export interface MonthCell {
  iso: string;
  jalali: JalaliDate;
  gregorian: GregorianDate;
  hijri: HijriDate;
  imperial: ImperialDate;
  isCurrentMonth: boolean;
  weekdayIndex: number; // 0 = Sat .. 6 = Fri
}

export function buildJalaliMonthGrid(jy: number, jm: number, weekStartsOnSaturday = true): MonthCell[] {
  const firstDayIso = jalaliToIso(jy, jm, 1);
  const firstWeekdaySat = getPersianWeekdayIndex(firstDayIso); // 0 Sat .. 6 Fri
  // If week starts on Monday (international option): Sat=5, Sun=6, Mon=0, Tue=1, Wed=2, Thu=3, Fri=4
  const offset = weekStartsOnSaturday
    ? firstWeekdaySat
    : (firstWeekdaySat + 5) % 7;

  const daysInMonth = jalaaliMonthLength(jy, jm);
  const totalCells = offset + daysInMonth > 35 ? 42 : 35;
  const startIso = addDaysIso(firstDayIso, -offset);

  const cells: MonthCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const iso = addDaysIso(startIso, i);
    const jalali = isoToJalali(iso);
    const gregorian = parseIsoDate(iso);
    const hijri = isoToHijri(iso);
    const imperial = jalaliToImperial(jalali.jy, jalali.jm, jalali.jd);
    const weekdayIndex = getPersianWeekdayIndex(iso);
    cells.push({
      iso,
      jalali,
      gregorian,
      hijri,
      imperial,
      isCurrentMonth: jalali.jy === jy && jalali.jm === jm,
      weekdayIndex,
    });
  }
  return cells;
}

export function buildWeekDays(anchorIso: string, weekStartsOnSaturday = true): MonthCell[] {
  const wdSat = getPersianWeekdayIndex(anchorIso);
  const offset = weekStartsOnSaturday ? wdSat : (wdSat + 5) % 7;
  const startIso = addDaysIso(anchorIso, -offset);
  const cells: MonthCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const iso = addDaysIso(startIso, i);
    const jalali = isoToJalali(iso);
    cells.push({
      iso,
      jalali,
      gregorian: parseIsoDate(iso),
      hijri: isoToHijri(iso),
      imperial: jalaliToImperial(jalali.jy, jalali.jm, jalali.jd),
      isCurrentMonth: true,
      weekdayIndex: getPersianWeekdayIndex(iso),
    });
  }
  return cells;
}

export function getDaysDifference(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  const t1 = Date.UTC(a.gy, a.gm - 1, a.gd);
  const t2 = Date.UTC(b.gy, b.gm - 1, b.gd);
  return Math.round((t2 - t1) / 86400000);
}

export function isLeapGregorianYear(gy: number): boolean {
  return (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
}

export function gregorianMonthLength(gy: number, gm: number): number {
  if (gm === 2) return isLeapGregorianYear(gy) ? 29 : 28;
  if ([4, 6, 9, 11].includes(gm)) return 30;
  return 31;
}

export function hijriToIso(hy: number, hm: number, hd: number): string {
  // Algorithmic tabular Islamic JDN estimate, then refine against isoToHijri (Umm al-Qura)
  const safeMonth = Math.min(12, Math.max(1, hm));
  const safeDay = Math.min(30, Math.max(1, hd));
  const jdn =
    Math.floor((11 * hy + 3) / 30) +
    354 * hy +
    30 * safeMonth -
    Math.floor((safeMonth - 1) / 2) +
    safeDay +
    1948440 -
    385;

  const approx = d2g(jdn);
  const approxIso = toIsoDate(approx.gy, approx.gm, approx.gd);

  for (let delta = 0; delta <= 6; delta += 1) {
    const offsets = delta === 0 ? [0] : [delta, -delta];
    for (const off of offsets) {
      const candidate = addDaysIso(approxIso, off);
      const h = isoToHijri(candidate);
      if (h.hy === hy && h.hm === safeMonth && h.hd === safeDay) {
        return candidate;
      }
    }
  }

  // If day 30 was requested in a 29-day lunar month, snap to day 29 of that month
  if (safeDay === 30) {
    for (let delta = -6; delta <= 6; delta += 1) {
      const candidate = addDaysIso(approxIso, delta);
      const h = isoToHijri(candidate);
      if (h.hy === hy && h.hm === safeMonth && h.hd === 29) {
        return candidate;
      }
    }
  }

  return approxIso;
}
