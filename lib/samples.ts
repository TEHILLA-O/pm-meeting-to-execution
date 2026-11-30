export const SOLACE_TRANSCRIPT = `Amara Okonkwo: Thanks for making the time. Decision: we will keep the April soft launch and cut referrals from this release.

Jonah Ellis: I will send the revised timeline by Friday.

Amara Okonkwo: Priya, can you own the empty states by next Tuesday?

Priya Shah: Yes. I will share the updated consent screens tomorrow.

Leo Mensah: I will patch the audit log export by end of week.

Sable Quinn: Open question: do we wait for legal on the consent copy?

Mateo Ruiz: I will take the interview notes to the client in 3 days.

Hana Ito: Should the launch note mention the referral cut?

Ezra Cole: I will confirm hosting limits by end of month.`;

export const KITE_TRANSCRIPT = `Sable Quinn: Decision: the homepage leads with the new delivery promise.

Naomi Berg: I will send the product photos by Friday.

Jonah Ellis: I will update the launch checklist tomorrow.

Priya Shah: I will revise the nav labels by next Wednesday.

Leo Mensah: Open question: are we still cutting the gift wrap option?`;

export const HALCYON_TRANSCRIPT = `Amara Okonkwo: Decision: we freeze the booking copy this Thursday.

Hana Ito: I will file the final headlines by Friday.

Ezra Cole: I will ship the fare calendar fix tomorrow.

Mateo Ruiz: I will share the test notes by end of week.

Lina Ortiz: Open question: does the fare table keep the old city names?`;

export const ATLAS_TRANSCRIPT = `Leo Mensah: The lane report is late again.

Amara Okonkwo: Decision: we pause the customs widget until the data contract is signed.

Ezra Cole: I will chase the contract by Friday.

Jonah Ellis: Open question: who signs for Atlas, Mara or the ops lead?

Priya Shah: I will park the widget frames tomorrow.`;

export type SampleMeeting = {
  id: string;
  title: string;
  projectId: string;
  filename: string;
  transcript: string;
  attendeeIds: string[];
};

export const SAMPLES: SampleMeeting[] = [
  {
    id: "solace",
    title: "Solace weekly",
    projectId: "solace",
    filename: "solace-weekly.txt",
    transcript: SOLACE_TRANSCRIPT,
    attendeeIds: ["amara", "jonah", "priya", "leo", "sable", "mateo", "hana", "ezra", "ife"],
  },
  {
    id: "kite",
    title: "Kite launch check",
    projectId: "kite",
    filename: "kite-launch.txt",
    transcript: KITE_TRANSCRIPT,
    attendeeIds: ["sable", "naomi", "jonah", "priya", "leo"],
  },
  {
    id: "atlas",
    title: "Atlas risk standup",
    projectId: "atlas",
    filename: "atlas-standup.vtt",
    transcript: ATLAS_TRANSCRIPT,
    attendeeIds: ["leo", "amara", "ezra", "jonah", "priya", "mara"],
  },
];
