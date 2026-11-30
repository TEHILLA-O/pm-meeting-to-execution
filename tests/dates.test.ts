import { describe, expect, it } from "vitest";
import { addDays, findDuePhrase, parseDuePhrase, weekday } from "@/lib/dates";

const MONDAY = "2026-11-30";

describe("parseDuePhrase", () => {
  it("knows the anchor weekday", () => {
    expect(weekday(MONDAY)).toBe(1);
  });

  it("reads relative days from the meeting date", () => {
    expect(parseDuePhrase("today", MONDAY)).toBe(MONDAY);
    expect(parseDuePhrase("tonight", MONDAY)).toBe(MONDAY);
    expect(parseDuePhrase("eod", MONDAY)).toBe(MONDAY);
    expect(parseDuePhrase("tomorrow", MONDAY)).toBe("2026-12-01");
    expect(parseDuePhrase("in 3 days", MONDAY)).toBe("2026-12-03");
    expect(parseDuePhrase("in three days", MONDAY)).toBe("2026-12-03");
    expect(parseDuePhrase("in 2 weeks", MONDAY)).toBe("2026-12-14");
    expect(parseDuePhrase("next week", MONDAY)).toBe("2026-12-07");
  });

  it("reads weekdays, including next week", () => {
    expect(parseDuePhrase("Friday", MONDAY)).toBe("2026-12-04");
    expect(parseDuePhrase("by Friday", MONDAY)).toBe("2026-12-04");
    expect(parseDuePhrase("this Thursday", MONDAY)).toBe("2026-12-03");
    expect(parseDuePhrase("next Tuesday", MONDAY)).toBe("2026-12-08");
    expect(parseDuePhrase("next Wednesday", MONDAY)).toBe("2026-12-09");
    expect(parseDuePhrase("end of week", MONDAY)).toBe("2026-12-04");
    expect(parseDuePhrase("end of month", MONDAY)).toBe(MONDAY);
    expect(parseDuePhrase("end of month", "2026-11-10")).toBe("2026-11-30");
    expect(parseDuePhrase("end of the month", "2026-12-04")).toBe("2026-12-31");
  });

  it("reads calendar dates and rolls past days forward", () => {
    expect(parseDuePhrase("18 March", MONDAY)).toBe("2027-03-18");
    expect(parseDuePhrase("March 18 2026", MONDAY)).toBe("2026-03-18");
    expect(parseDuePhrase("4 Dec", MONDAY)).toBe("2026-12-04");
    expect(parseDuePhrase("the 15th", MONDAY)).toBe("2026-12-15");
    expect(parseDuePhrase("the 30th", MONDAY)).toBe(MONDAY);
    expect(parseDuePhrase("the 2nd", MONDAY)).toBe("2026-12-02");
  });

  it("returns null when no timing was said", () => {
    expect(parseDuePhrase("soon", MONDAY)).toBeNull();
    expect(parseDuePhrase("", MONDAY)).toBeNull();
    expect(addDays(MONDAY, 0)).toBe(MONDAY);
  });
});

describe("findDuePhrase", () => {
  it("pulls the timing words out of a sentence", () => {
    expect(findDuePhrase("I will send the revised timeline by Friday.")).toBe("Friday");
    expect(findDuePhrase("Priya, can you own the empty states by next Tuesday?")).toBe("next Tuesday");
    expect(findDuePhrase("I will share the updated consent screens tomorrow.")).toBe("tomorrow");
    expect(findDuePhrase("I will patch the audit log export by end of week.")).toBe("end of week");
    expect(findDuePhrase("I will take the interview notes to the client in 3 days.")).toBe("in 3 days");
    expect(findDuePhrase("I will confirm hosting limits by end of month.")).toBe("end of month");
    expect(findDuePhrase("We should talk about the tone.")).toBeNull();
  });
});
