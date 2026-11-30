"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";

export function MoveMenu({
  label,
  options,
  onPick,
}: {
  label: string;
  options: { value: string; label: string }[];
  onPick: (value: string) => void;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="press rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink">
        {label}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu-content z-50 min-w-36 p-1" sideOffset={6} align="end">
          <div className="pop-in">
          {options.map((option) => (
            <Menu.Item
              key={option.value}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-indigo-soft"
              onSelect={() => onPick(option.value)}
            >
              {option.label}
            </Menu.Item>
          ))}
          </div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
