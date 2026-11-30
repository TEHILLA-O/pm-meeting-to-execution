import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#241f3d",
          color: "#f4efe4",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 0 }}>Marlow Studio</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, lineHeight: 0.95 }}>Meeting to Execution</div>
          <div style={{ marginTop: 28, fontSize: 32, color: "#d9d3c6", maxWidth: 760 }}>
            Transcripts become owners, dates, tasks, and follow up drafts.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
