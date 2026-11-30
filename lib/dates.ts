const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return toIso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function weekday(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function toIso(year: number, month: number, day: number): string {
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

function mondayOf(iso: string): string {
  const monIndex = (weekday(iso) + 6) % 7;
  return addDays(iso, -monIndex);
}

function upcomingWeekday(iso: string, target: number): string {
  const delta = (target - weekday(iso) + 7) % 7;
  return addDays(iso, delta);
}

function weekdayNextWeek(iso: string, target: number): string {
  const nextMonday = addDays(mondayOf(iso), 7);
  const offset = (target + 6) % 7;
  return addDays(nextMonday, offset);
}

function endOfMonth(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month, 0));
  return toIso(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function clampDay(year: number, month: number, day: number): string {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return toIso(year, month, Math.min(day, last));
}

function rollForward(iso: string, anchor: string): string {
  if (iso >= anchor) return iso;
  const [year, month, day] = iso.split("-").map(Number);
  return toIso(year + 1, month, day);
}

function ordinalDay(iso: string, day: number): string {
  const [year, month, current] = iso.split("-").map(Number);
  if (day >= current) return clampDay(year, month, day);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return clampDay(nextYear, nextMonth, day);
}

function parseCount(raw: string): number | null {
  const lower = raw.toLowerCase();
  if (/^\d+$/.test(lower)) return Number(lower);
  return NUMBER_WORDS[lower] ?? null;
}

export function parseDuePhrase(phrase: string, anchor: string): string | null {
  if (!isIsoDate(anchor)) return null;
  const text = phrase.trim().toLowerCase().replace(/\.$/, "").replace(/,/g, "");
  if (!text) return null;
  if (isIsoDate(text)) return text;

  if (text === "today" || text === "tonight" || text === "eod" || text === "end of day" || text === "cob" || text === "close of business") {
    return anchor;
  }
  if (text === "tomorrow") return addDays(anchor, 1);
  if (text === "end of week" || text === "eow" || text === "this week" || text === "by end of week") {
    return upcomingWeekday(anchor, 5);
  }
  if (text === "end of month" || text === "end of the month" || text === "by the end of the month" || text === "month end") {
    return endOfMonth(anchor);
  }
  if (text === "next week") return addDays(mondayOf(anchor), 7);

  const inDays = text.match(/^in (\d+|[a-z]+) days?$/);
  if (inDays) {
    const count = parseCount(inDays[1]);
    if (count !== null) return addDays(anchor, count);
  }
  const inWeeks = text.match(/^in (\d+|[a-z]+) weeks?$/);
  if (inWeeks) {
    const count = parseCount(inWeeks[1]);
    if (count !== null) return addDays(anchor, count * 7);
  }

  const nextNamed = text.match(/^(?:by |on |before |due )?next (sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/);
  if (nextNamed) return weekdayNextWeek(anchor, WEEKDAYS[nextNamed[1]]);

  const thisNamed = text.match(/^(?:by |on |before |due |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/);
  if (thisNamed) return upcomingWeekday(anchor, WEEKDAYS[thisNamed[1]]);

  const monthFirst = text.match(/^(?:by |on |before )?([a-z]+)\s+(\d{1,2})(?:\s+(\d{4}))?$/);
  if (monthFirst && MONTHS[monthFirst[1]]) {
    const month = MONTHS[monthFirst[1]];
    const day = Number(monthFirst[2]);
    const year = monthFirst[3] ? Number(monthFirst[3]) : Number(anchor.slice(0, 4));
    if (day >= 1 && day <= 31) {
      const iso = clampDay(year, month, day);
      return monthFirst[3] ? iso : rollForward(iso, anchor);
    }
  }

  const dayFirst = text.match(/^(?:by |on |before )?(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?$/);
  if (dayFirst && MONTHS[dayFirst[2]]) {
    const day = Number(dayFirst[1]);
    const month = MONTHS[dayFirst[2]];
    const year = dayFirst[3] ? Number(dayFirst[3]) : Number(anchor.slice(0, 4));
    if (day >= 1 && day <= 31) {
      const iso = clampDay(year, month, day);
      return dayFirst[3] ? iso : rollForward(iso, anchor);
    }
  }

  const ordinal = text.match(/^(?:by |on |before )?the (\d{1,2})(?:st|nd|rd|th)$/);
  if (ordinal) {
    const day = Number(ordinal[1]);
    if (day >= 1 && day <= 31) return ordinalDay(anchor, day);
  }

  return null;
}

const PHRASE_PATTERNS: RegExp[] = [
  /\b(?:by the end of the month|end of the month|end of month|month end)\b/i,
  /\b(?:by end of week|end of week|this week)\b/i,
  /\b(?:end of day|close of business)\b/i,
  /\b(?:in (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an) weeks?)\b/i,
  /\b(?:in (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an) days?)\b/i,
  /\bnext (?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,
  /\bthis (?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,
  /\b(?:by|on|before|due) (?:next |this )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,
  /\b(?:tomorrow|tonight|today|eod|eow|cob|next week)\b/i,
  /\b(?:by|on|before) ([a-z]+ \d{1,2}(?:,? \d{4})?)\b/i,
  /\b(?:by|on|before) (\d{1,2} [a-z]+(?: \d{4})?)\b/i,
  /\b(?:by|on|before) the (\d{1,2}(?:st|nd|rd|th))\b/i,
  /\b(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,
];

export function findDuePhrase(text: string): string | null {
  for (const pattern of PHRASE_PATTERNS) {
    const match = pattern.exec(text);
    if (!match) continue;
    if (match[1] && /the /i.test(match[0]) && /st|nd|rd|th/i.test(match[1])) {
      return `the ${match[1]}`;
    }
    if (match[1] && /(?:by|on|before) /i.test(match[0]) && !WEEKDAYS[match[1].toLowerCase()]) {
      return match[1].replace(/,/g, "");
    }
    return match[0].replace(/^(?:by|on|before|due)\s+/i, "");
  }
  return null;
}

export function resolveDue(text: string, anchor: string): { dueOn: string | null; duePhrase: string | null } {
  const duePhrase = findDuePhrase(text);
  if (!duePhrase) return { dueOn: null, duePhrase: null };
  return { dueOn: parseDuePhrase(duePhrase, anchor), duePhrase };
}
