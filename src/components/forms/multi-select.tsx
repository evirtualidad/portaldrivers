"use client";

import { cn } from "@/lib/utils";

export type MultiSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export function MultiSelect({
  name,
  options,
  defaultValues = [],
  className,
}: {
  name: string;
  options: MultiSelectOption[];
  defaultValues?: string[];
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "group relative flex cursor-pointer items-center gap-3 rounded-lg border bg-background px-3 py-2.5 text-sm transition-colors hover:bg-accent",
            option.disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <input
            type="checkbox"
            name={name}
            value={option.value}
            defaultChecked={defaultValues.includes(option.value)}
            disabled={option.disabled}
            className="size-4 shrink-0 accent-primary"
          />
          <span className="min-w-0 truncate">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
