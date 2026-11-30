"use client";

import { cn } from "@/lib/cn";
import type { PipelineStep } from "@/lib/stage";

export function Pipeline({
  steps,
  current,
  onJump,
}: {
  steps: PipelineStep[];
  current: number;
  onJump?: (id: PipelineStep["id"]) => void;
}) {
  return (
    <ol className="flex max-w-full gap-2 overflow-x-auto pb-1">
      {steps.map((step, index) => {
        const state = step.done ? "done" : index === current ? "now" : "ahead";
        const Comp = onJump ? "button" : "div";
        return (
          <li key={step.id} className="flex min-w-0 items-center gap-2">
            <Comp
              type={onJump ? "button" : undefined}
              onClick={onJump ? () => onJump(step.id) : undefined}
              className={cn(
                "press flex items-center gap-2 rounded-full border px-3 py-1.5 text-left text-[13px] font-medium",
                state === "done" && "border-pine/20 bg-pine-soft text-pine",
                state === "now" && "border-[#e4d3a8] bg-[#fbf6ea] text-[#7a5b16]",
                state === "ahead" && "border-line bg-paper-raised text-ink-faint",
              )}
            >
              <span
                className={cn(
                  "grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold",
                  state === "done" && "bg-pine text-white",
                  state === "now" && "bg-[#c6a15a] text-[#2a2112]",
                  state === "ahead" && "bg-paper-sunken text-ink-faint",
                )}
              >
                {index + 1}
              </span>
              <span className="whitespace-nowrap">{step.label}</span>
            </Comp>
            {index < steps.length - 1 ? <span className="hidden h-px w-4 bg-line sm:block" aria-hidden /> : null}
          </li>
        );
      })}
    </ol>
  );
}
