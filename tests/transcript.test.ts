import { describe, expect, it } from "vitest";
import { parseTranscriptFile, splitTurns } from "@/lib/transcript";

describe("parseTranscriptFile", () => {
  it("keeps speaker labels from a plain transcript", () => {
    const turns = splitTurns("Jonah Ellis: I will send the notes by Friday.\nPriya Shah: I can take the frames.");
    expect(turns).toEqual([
      { speaker: "Jonah Ellis", text: "I will send the notes by Friday." },
      { speaker: "Priya Shah", text: "I can take the frames." },
    ]);
  });

  it("drops VTT timings and keeps cue text", () => {
    const vtt = `WEBVTT

00:00:01.000 --> 00:00:04.000
Amara Okonkwo: Decision: we ship on Friday.

00:00:04.200 --> 00:00:08.000
Jonah Ellis: I will send the timeline by Friday.
`;
    const text = parseTranscriptFile("weekly.vtt", vtt);
    expect(text).not.toMatch(/-->/);
    expect(text).toContain("Amara Okonkwo: Decision: we ship on Friday.");
    expect(text).toContain("Jonah Ellis: I will send the timeline by Friday.");
  });

  it("drops SRT indexes and timings", () => {
    const srt = `1
00:00:01,000 --> 00:00:03,000
Hana Ito: I will file the headlines by Friday.

2
00:00:03,200 --> 00:00:06,000
Ezra Cole: I will ship the fix tomorrow.
`;
    const text = parseTranscriptFile("readout.srt", srt);
    expect(text).not.toMatch(/^\d+$/m);
    expect(text).toContain("Hana Ito: I will file the headlines by Friday.");
    expect(text).toContain("Ezra Cole: I will ship the fix tomorrow.");
  });
});
