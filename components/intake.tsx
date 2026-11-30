"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SAMPLES } from "@/lib/samples";
import { PEOPLE, PROJECTS } from "@/lib/studio";
import type { Attendee } from "@/lib/types";
import { api, type MeetingData } from "@/lib/view";
import { useAccess } from "./access";
import { Button } from "./ui/button";
import { Choice } from "./ui/select";

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function Intake() {
  const router = useRouter();
  const [title, setTitle] = useState("Solace weekly");
  const [projectId, setProjectId] = useState("solace");
  const [heldOn, setHeldOn] = useState(todayIso);
  const [transcript, setTranscript] = useState(SAMPLES[0]?.transcript ?? "");
  const [selected, setSelected] = useState<string[]>(["amara", "jonah", "priya", "leo", "sable", "ife"]);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guests, setGuests] = useState<Attendee[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const access = useAccess();
  const locked = !access.canWrite;

  function chooseProject(nextId: string) {
    setProjectId(nextId);
    const nextClient = PEOPLE.find((person) => person.kind === "client" && person.projectId === nextId);
    setSelected((current) => {
      const kept = current.filter((personId) => PEOPLE.find((person) => person.id === personId)?.kind !== "client");
      return nextClient ? [...kept, nextClient.id] : kept;
    });
  }

  function attendees(): Attendee[] {
    const people = PEOPLE.filter((person) => selected.includes(person.id)).map((person) => ({
      name: person.name,
      email: person.email,
      role: person.role,
      kind: person.kind,
    }));
    const seen = new Set(people.map((person) => person.email));
    return [...people, ...guests.filter((guest) => !seen.has(guest.email))];
  }

  function loadSample(id: string) {
    const sample = SAMPLES.find((item) => item.id === id);
    if (!sample) return;
    setTitle(sample.title);
    setProjectId(sample.projectId);
    setTranscript(sample.transcript);
    setSelected(sample.attendeeIds);
    setFile(null);
    setError(null);
  }

  async function readPasted() {
    setBusy("read");
    setError(null);
    try {
      const result = await api<MeetingData>("/api/pipeline", {
        method: "POST",
        body: JSON.stringify({
          title,
          projectId,
          heldOn,
          transcript,
          attendees: attendees(),
          source: "paste",
        }),
      });
      router.push(`/meetings/${result.meeting.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The transcript could not be read.");
      setBusy(null);
    }
  }

  async function readFile() {
    if (!file) {
      setError("Choose a txt, vtt, or srt file.");
      return;
    }
    setBusy("upload");
    setError(null);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("title", title);
      form.set("projectId", projectId);
      form.set("heldOn", heldOn);
      form.set("attendees", JSON.stringify(attendees()));
      const result = await api<MeetingData>("/api/meetings/upload", { method: "POST", body: form });
      router.push(`/meetings/${result.meeting.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The file could not be read.");
      setBusy(null);
    }
  }

  async function simulate() {
    setBusy("fireflies");
    setError(null);
    try {
      const result = await api<MeetingData>("/api/demo/fireflies", { method: "POST" });
      router.push(`/meetings/${result.meeting.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The sample delivery did not land.");
      setBusy(null);
    }
  }

  function addGuest() {
    if (!guestName.trim() || !guestEmail.includes("@")) {
      setError("A guest needs a name and an email.");
      return;
    }
    setGuests((current) => [...current, { name: guestName.trim(), email: guestEmail.trim(), role: "Guest", kind: "client" }]);
    setGuestName("");
    setGuestEmail("");
    setError(null);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl leading-none">New meeting</h1>
      <p className="mt-3 text-sm leading-6 text-ink-soft">
        Paste a transcript, upload a txt, vtt, or srt file, or simulate a Fireflies delivery. Relative dates such as Friday and next Tuesday are read from the meeting day.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {SAMPLES.map((sample) => (
          <button key={sample.id} type="button" className="press rounded-full border border-line bg-paper-raised px-3 py-1.5 text-sm" onClick={() => loadSample(sample.id)}>
            {sample.title}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 rounded-card border border-line bg-paper-raised p-4 shadow-card sm:p-5">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Title</span>
          <input className="field" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Project</span>
            <Choice label="Project" value={projectId} onChange={chooseProject} options={PROJECTS.map((project) => ({ value: project.id, label: project.name }))} />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Meeting day</span>
            <input className="field" type="date" value={heldOn} onChange={(event) => setHeldOn(event.target.value)} />
          </label>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">People in the room</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {PEOPLE.filter((person) => person.kind === "studio" || person.projectId === projectId).map((person) => {
              const checked = selected.includes(person.id);
              return (
                <label key={person.id} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      setSelected((current) => (current.includes(person.id) ? current.filter((id) => id !== person.id) : [...current, person.id]));
                    }}
                  />
                  <span>
                    {person.name}
                    <span className="block text-xs text-ink-faint">{person.role}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input className="field" placeholder="Guest name" aria-label="Guest name" value={guestName} onChange={(event) => setGuestName(event.target.value)} />
          <input className="field" placeholder="Guest email" aria-label="Guest email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} />
          <Button type="button" variant="quiet" onClick={addGuest}>
            Add guest
          </Button>
        </div>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Transcript</span>
          <textarea className="field min-h-64 resize-y leading-6" value={transcript} onChange={(event) => setTranscript(event.target.value)} />
        </label>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Or upload a file</span>
          <input
            className="block w-full text-sm"
            type="file"
            accept=".txt,.vtt,.srt,text/plain"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>

        {error ? (
          <p role="alert" className="rounded-xl bg-rose-soft px-3 py-2 text-sm text-rose">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={readPasted} disabled={locked || busy !== null}>
            {busy === "read" ? "Reading" : "Read the transcript"}
          </Button>
          <Button type="button" variant="quiet" onClick={readFile} disabled={locked || busy !== null}>
            {busy === "upload" ? "Reading file" : "Upload and read"}
          </Button>
          <Button type="button" variant="ghost" onClick={simulate} disabled={locked || busy !== null}>
            {busy === "fireflies" ? "Receiving" : "Simulate Fireflies"}
          </Button>
        </div>
      </div>
    </div>
  );
}
