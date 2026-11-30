import { avatarClass, initials } from "@/lib/format";
import { cn } from "@/lib/cn";

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", avatarClass(name), className)} aria-hidden>
      {initials(name)}
    </span>
  );
}
