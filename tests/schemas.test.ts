import { describe, expect, it } from "vitest";
import { extractionFromModel, ModelExtractionSchema } from "@/lib/schemas";

describe("model extraction schema", () => {
  it("rejects a payload that is not the agreed shape", () => {
    const parsed = ModelExtractionSchema.safeParse({ summary: "", decisions: [], actionItems: [], openQuestions: [] });
    expect(parsed.success).toBe(false);
  });

  it("resolves due phrases and canonical owner names", () => {
    const parsed = ModelExtractionSchema.parse({
      summary: "Two commitments from the weekly.",
      decisions: [{ text: "Keep the soft launch.", owner: "Amara" }],
      actionItems: [
        {
          title: "Send the timeline",
          owner: "Jonah",
          duePhrase: "Friday",
          priority: "medium",
          sourceQuote: "I will send the timeline by Friday.",
        },
      ],
      openQuestions: [{ text: "Who signs?", raisedBy: "Sable Quinn" }],
    });
    const extraction = extractionFromModel(
      parsed,
      [
        { name: "Amara Okonkwo", email: "amara@marlow.studio" },
        { name: "Jonah Ellis", email: "jonah@marlow.studio" },
        { name: "Sable Quinn", email: "sable@marlow.studio" },
      ],
      "2026-11-30",
      "model",
    );
    expect(extraction.decisions[0].ownerName).toBe("Amara Okonkwo");
    expect(extraction.actionItems[0]).toMatchObject({ ownerName: "Jonah Ellis", dueOn: "2026-12-04" });
    expect(extraction.openQuestions[0].raisedBy).toBe("Sable Quinn");
  });
});
