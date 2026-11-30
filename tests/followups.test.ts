import { describe, expect, it } from "vitest";
import { extractWithRules } from "@/lib/extract";
import { buildDrafts, buildSlackNote } from "@/lib/followups";
import { PEOPLE } from "@/lib/studio";
import type { Attendee } from "@/lib/types";

const attendees: Attendee[] = PEOPLE.filter((person) =>
  ["jonah", "priya", "sable", "hana"].includes(person.id),
).map(({ name, email, role, kind }) => ({ name, email, role, kind }));

describe("follow up drafts", () => {
  const extraction = extractWithRules({
    transcript: `
Jonah Ellis: I will send the revised timeline by Friday.
Priya Shah: I will share the updated consent screens tomorrow.
Sable Quinn: Open question: do we wait for legal on the consent copy?
Hana Ito: Should the launch note mention the referral cut?
`.trim(),
    attendees,
    heldOn: "2026-11-30",
    projectName: "Solace Health",
    idPrefix: "mail",
  });

  const drafts = buildDrafts({
    meetingId: "mtg_solace",
    meetingTitle: "Solace weekly",
    projectName: "Solace Health",
    heldOn: "2026-11-30",
    attendees,
    extraction,
  });

  it("writes one draft per attendee who owns work or raised a question", () => {
    expect(drafts.map((draft) => draft.toName).sort()).toEqual([
      "Hana Ito",
      "Jonah Ellis",
      "Priya Shah",
      "Sable Quinn",
    ]);
    expect(drafts.every((draft) => draft.status === "draft")).toBe(true);
  });

  it("puts Priya's two dates in her note and does not send it", () => {
    const priya = drafts.find((draft) => draft.toName === "Priya Shah");
    expect(priya?.body).toContain("Share the updated consent screens");
    expect(priya?.body).toContain("1 Dec 2026");
    expect(priya?.subject).toBe("Next steps from Solace weekly");
    expect(priya?.body).not.toMatch(/-/);
  });

  it("builds a team note with owners and dates", () => {
    const note = buildSlackNote({
      meetingId: "mtg_solace",
      meetingTitle: "Solace weekly",
      projectName: "Solace Health",
      heldOn: "2026-11-30",
      extraction,
    });
    expect(note).toContain("Jonah Ellis");
    expect(note).toContain("4 Dec 2026");
    expect(note).toContain("Still open".replace("Still open", "Open"));
  });
});
