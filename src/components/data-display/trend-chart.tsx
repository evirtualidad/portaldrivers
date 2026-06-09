export type TrendPoint = {
  label: string;
  value: number;
};

export function TrendChart({
  points,
  emptyLabel = "No hay registros para este período.",
}: {
  points: TrendPoint[];
  emptyLabel?: string;
}) {
  const maximum = Math.max(...points.map((point) => point.value), 1);

  if (!points.some((point) => point.value > 0)) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div role="img" aria-label="Tendencia de registros">
      <svg
        viewBox="0 0 800 170"
        className="h-44 w-full overflow-visible"
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="150"
          x2="800"
          y2="150"
          className="stroke-border"
        />
        {points.map((point, index) => {
          const height = Math.max((point.value / maximum) * 125, 3);
          const x = index * 100 + 20;
          return (
            <g key={point.label}>
              <rect
                x={x}
                y={150 - height}
                width="60"
                height={height}
                rx="6"
                className="fill-primary/80"
              />
              <text
                x={x + 30}
                y={140 - height}
                textAnchor="middle"
                className="fill-foreground text-xs font-medium"
              >
                {point.value}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="grid grid-cols-8 gap-1">
        {points.map((point) => (
          <span
            key={point.label}
            className="truncate text-center text-[10px] text-muted-foreground sm:text-xs"
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}
