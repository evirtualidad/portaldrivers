export type DistributionItem = {
  label: string;
  value: number;
  helper?: string;
};

export function DistributionList({
  items,
  emptyLabel = "No hay datos para este período.",
}: {
  items: DistributionItem[];
  emptyLabel?: string;
}) {
  const maximum = Math.max(...items.map((item) => item.value), 1);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.label} className="space-y-2">
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{item.label}</p>
              {item.helper && (
                <p className="text-xs text-muted-foreground">{item.helper}</p>
              )}
            </div>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {item.value}
            </span>
          </div>
          <progress
            value={item.value}
            max={maximum}
            className="h-1.5 w-full overflow-hidden rounded-full bg-secondary accent-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
            aria-label={`${item.label}: ${item.value}`}
          />
        </div>
      ))}
    </div>
  );
}
