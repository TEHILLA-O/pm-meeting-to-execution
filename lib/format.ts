const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDay(iso: string | null | undefined, withYear = false): string {
  if (!iso) return "No date";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const day = Number(match[3]);
  const month = MONTHS[Number(match[2]) - 1] ?? match[2];
  if (withYear) return `${day} ${month} ${match[1]}`;
  return `${day} ${month}`;
}

export function formatDayLong(iso: string | null | undefined): string {
  return formatDay(iso, true);
}

export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 150));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

const AVATAR_COLORS = [
  "bg-[#efe7d6] text-[#6b4b16]",
  "bg-[#e7eef8] text-[#243e68]",
  "bg-[#e5f3f0] text-[#1d6b62]",
  "bg-[#f3e8ee] text-[#6d2944]",
  "bg-[#eeedf7] text-[#3c3680]",
  "bg-[#f7eee4] text-[#8d4f12]",
];

export function avatarClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash + name.charCodeAt(i) * (i + 1)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function columnLabel(column: "todo" | "doing" | "review" | "done"): string {
  if (column === "todo") return "To do";
  if (column === "doing") return "In progress";
  if (column === "review") return "Review";
  return "Done";
}

export function sourceLabel(source: string): string {
  if (source === "fireflies") return "Fireflies";
  if (source === "upload") return "Upload";
  if (source === "paste") return "Pasted";
  return "Sample";
}

export function providerLabel(provider: string | null): string {
  if (provider === "gemini") return "Gemini";
  if (provider === "groq") return "Groq";
  if (provider === "openai") return "ChatGPT";
  if (provider === "rules") return "Studio reader";
  return "Not read yet";
}

export function priorityLabel(priority: string): string {
  if (priority === "high") return "High";
  if (priority === "low") return "Low";
  return "Medium";
}
