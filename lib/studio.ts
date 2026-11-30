import type { Person, Project } from "./types";

export const STUDIO_NAME = "Marlow Studio";

export const PROJECTS: Project[] = [
  {
    id: "kite",
    name: "Kite Retail",
    client: "Kite",
    phase: "Build",
    summary: "A faster path from browse to the door.",
  },
  {
    id: "solace",
    name: "Solace Health",
    client: "Solace",
    phase: "Build",
    summary: "The patient portal for visits after the appointment.",
  },
  {
    id: "vesper",
    name: "Vesper Hotels",
    client: "Vesper",
    phase: "Discovery",
    summary: "A quieter site for the city hotels.",
  },
  {
    id: "atlas",
    name: "Atlas Freight",
    client: "Atlas",
    phase: "Build",
    summary: "Lane status the ops team can trust.",
  },
  {
    id: "nori",
    name: "Nori Foods",
    client: "Nori",
    phase: "Launch",
    summary: "The weekly box, from menu to door.",
  },
  {
    id: "brightpath",
    name: "Brightpath Schools",
    client: "Brightpath",
    phase: "Discovery",
    summary: "Notes and attendance parents can actually use.",
  },
  {
    id: "copperline",
    name: "Copperline Bank",
    client: "Copperline",
    phase: "Build",
    summary: "Onboarding that does not ask twice.",
  },
  {
    id: "halcyon",
    name: "Halcyon Travel",
    client: "Halcyon",
    phase: "Launch",
    summary: "Fares and booking copy, tightened.",
  },
];

export const PEOPLE: Person[] = [
  { id: "amara", name: "Amara Okonkwo", email: "amara@marlow.studio", role: "Delivery lead", kind: "studio" },
  { id: "jonah", name: "Jonah Ellis", email: "jonah@marlow.studio", role: "Product", kind: "studio" },
  { id: "priya", name: "Priya Shah", email: "priya@marlow.studio", role: "Design", kind: "studio" },
  { id: "leo", name: "Leo Mensah", email: "leo@marlow.studio", role: "Engineering", kind: "studio" },
  { id: "sable", name: "Sable Quinn", email: "sable@marlow.studio", role: "Client partner", kind: "studio" },
  { id: "mateo", name: "Mateo Ruiz", email: "mateo@marlow.studio", role: "Research", kind: "studio" },
  { id: "hana", name: "Hana Ito", email: "hana@marlow.studio", role: "Content", kind: "studio" },
  { id: "ezra", name: "Ezra Cole", email: "ezra@marlow.studio", role: "Engineering", kind: "studio" },
  { id: "naomi", name: "Naomi Berg", email: "naomi@kiteretail.example", role: "Brand director", kind: "client", projectId: "kite" },
  { id: "ife", name: "Ife Walsh", email: "ife.walsh@solacehealth.example", role: "Clinical lead", kind: "client", projectId: "solace" },
  { id: "elias", name: "Elias Voss", email: "elias@vesperhotels.example", role: "Marketing", kind: "client", projectId: "vesper" },
  { id: "mara", name: "Mara Quinn", email: "mara.quinn@atlasfreight.example", role: "Operations", kind: "client", projectId: "atlas" },
  { id: "ben", name: "Ben Adler", email: "ben@norifoods.example", role: "Founder", kind: "client", projectId: "nori" },
  { id: "ruth", name: "Ruth Adeyemi", email: "ruth@brightpath.example", role: "Principal", kind: "client", projectId: "brightpath" },
  { id: "chris", name: "Chris Pell", email: "chris.pell@copperline.example", role: "Product", kind: "client", projectId: "copperline" },
  { id: "lina", name: "Lina Ortiz", email: "lina@halcyontravel.example", role: "Editor", kind: "client", projectId: "halcyon" },
];

export function projectById(id: string): Project | undefined {
  return PROJECTS.find((project) => project.id === id);
}

export function personByEmail(email: string): Person | undefined {
  return PEOPLE.find((person) => person.email.toLowerCase() === email.toLowerCase());
}
