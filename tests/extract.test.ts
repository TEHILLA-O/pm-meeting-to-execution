import { describe, expect, it } from "vitest";
import { extractWithRules } from "@/lib/extract";
import { PEOPLE } from "@/lib/studio";
import type { Attendee } from "@/lib/types";

const HELD = "2026-11-30";

const attendees: Attendee[] = PEOPLE.filter((person) =>
  ["amara", "jonah", "priya", "leo", "sable", "mateo", "hana", "ezra", "ife"].includes(person.id),
).map(({ name, email, role, kind }) => ({ name, email, role, kind }));

const transcript = `
Amara Okonkwo: Thanks for making the time. Decision: we will keep the April soft launch and cut referrals from this release.

Jonah Ellis: I will send the revised timeline by Friday.

Amara Okonkwo: Priya, can you own the empty states by next Tuesday?

Priya Shah: Yes. I will share the updated consent screens tomorrow.

Leo Mensah: I will patch the audit log export by end of week.

Sable Quinn: Open question: do we wait for legal on the consent copy?

Mateo Ruiz: I will take the interview notes to the client in 3 days.

Hana Ito: Should the launch note mention the referral cut?

Ezra Cole: I will confirm hosting limits by end of month.
`.trim();

describe("extractWithRules", () => {
  const result = extractWithRules({
    transcript,
    attendees,
    heldOn: HELD,
    projectName: "Solace Health",
    idPrefix: "solace",
  });

  it("captures the decision without turning it into a task", () => {
    expect(result.decisions).toHaveLength(1);
    expect(result.decisions[0].text).toBe("We will keep the April soft launch and cut referrals from this release");
    expect(result.decisions[0].ownerName).toBe("Amara Okonkwo");
    expect(result.actionItems.some((item) => /soft launch/i.test(item.title))).toBe(false);
  });

  it("assigns owners and resolves deadlines from the meeting day", () => {
    const byOwner = Object.fromEntries(result.actionItems.map((item) => [item.title, item]));
    expect(byOwner["Send the revised timeline"]).toMatchObject({
      ownerName: "Jonah Ellis",
      dueOn: "2026-12-04",
      duePhrase: "Friday",
    });
    expect(byOwner["Own the empty states"]).toMatchObject({
      ownerName: "Priya Shah",
      dueOn: "2026-12-08",
      duePhrase: "next Tuesday",
    });
    expect(byOwner["Share the updated consent screens"]).toMatchObject({
      ownerName: "Priya Shah",
      dueOn: "2026-12-01",
    });
    expect(byOwner["Patch the audit log export"]).toMatchObject({
      ownerName: "Leo Mensah",
      dueOn: "2026-12-04",
    });
    expect(byOwner["Take the interview notes to the client"]).toMatchObject({
      ownerName: "Mateo Ruiz",
      dueOn: "2026-12-03",
    });
    expect(byOwner["Confirm hosting limits"]).toMatchObject({
      ownerName: "Ezra Cole",
      dueOn: "2026-11-30",
      duePhrase: "end of month",
    });
    expect(result.actionItems).toHaveLength(6);
  });

  it("keeps open questions separate from actions", () => {
    expect(result.openQuestions.map((item) => item.text)).toEqual([
      "Do we wait for legal on the consent copy",
      "Should the launch note mention the referral cut",
    ]);
    expect(result.openQuestions[0].raisedBy).toBe("Sable Quinn");
    expect(result.openQuestions[1].raisedBy).toBe("Hana Ito");
  });

  it("writes a summary the review screen can show", () => {
    expect(result.summary).toBe("From Solace Health: 1 decision, 6 actions, and 2 open questions.");
  });

  it("returns an empty capture when the transcript has no commitments", () => {
    const empty = extractWithRules({
      transcript: "Amara Okonkwo: Thanks everyone. That is all for today.",
      attendees,
      heldOn: HELD,
      projectName: "Vesper Hotels",
      idPrefix: "empty",
    });
    expect(empty.actionItems).toHaveLength(0);
    expect(empty.decisions).toHaveLength(0);
    expect(empty.summary).toMatch(/Nothing firm/);
  });
});
