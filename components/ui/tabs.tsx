"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { cn } from "@/lib/cn";

export function TabList({ children }: { children: React.ReactNode }) {
  return (
    <Tabs.List className="flex gap-1 overflow-x-auto rounded-full bg-paper-sunken p-1">{children}</Tabs.List>
  );
}

export function TabTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Tabs.Trigger
      value={value}
      className={cn(
        "press rounded-full px-3 py-1.5 text-sm font-medium text-ink-soft",
        "data-[state=active]:bg-paper-raised data-[state=active]:text-ink data-[state=active]:shadow-card",
      )}
    >
      {children}
    </Tabs.Trigger>
  );
}

export const TabRoot = Tabs.Root;
export const TabContent = Tabs.Content;
