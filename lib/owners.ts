import type { Attendee } from "./types";

export function matchOwner(raw: string | null | undefined, attendees: Attendee[]): Attendee | null {
  if (!raw) return null;
  const name = raw.trim().toLowerCase().replace(/\.$/, "");
  if (!name || name === "unassigned" || name === "someone" || name === "the team") return null;

  const exact = attendees.find((person) => person.name.toLowerCase() === name);
  if (exact) return exact;

  const email = attendees.find((person) => person.email.toLowerCase() === name);
  if (email) return email;

  const byFirst = attendees.filter((person) => {
    const first = person.name.toLowerCase().split(/\s+/)[0];
    return first === name || person.name.toLowerCase().startsWith(`${name} `);
  });
  if (byFirst.length === 1) return byFirst[0];

  const partial = attendees.filter((person) => person.name.toLowerCase().includes(name));
  if (partial.length === 1) return partial[0];
  return null;
}

export function ownerLabel(name: string | null): string {
  return name?.trim() ? name.trim() : "Unassigned";
}
