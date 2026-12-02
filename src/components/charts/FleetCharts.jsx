export function HorizontalBarChart({
  items,
  labelKey = "label",
  valueKey = "value",
  valueFormatter = (v) => v,
  color = "#2563eb",
}) {
  if (!items || items.length === 0) {
    return <p className="text-xs text-slate-400">No data available</p>;
  }

  const maxVal = Math.max(...items.map((i) => Number(i[valueKey] || 0)), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.round((val / maxVal) * 100);
        return (
          <div key={item[labelKey]} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 truncate pr-2">
                {item[labelKey]}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {valueFormatter(val)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(val > 0 ? 4 : 0, pct)}%`,
                  backgroundColor: item.color || color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutBreakdown({ items, totalLabel = "Total" }) {
  const total = items.reduce((sum, i) => sum + Number(i.value || 0), 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce((acc, item) => {
    const val = Number(item.value || 0);
    const ratio = total > 0 ? val / total : 0;
    const strokeLength = ratio * circumference;
    const prevOffset =
      acc.length > 0
        ? acc[acc.length - 1].nextOffset
        : 0;
    acc.push({
      ...item,
      strokeLength,
      strokeDashoffset: -prevOffset,
      nextOffset: prevOffset + strokeLength,
      pct: total > 0 ? Math.round(ratio * 100) : 0,
    });
    return acc;
  }, []);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="16"
          />
          {total > 0 &&
            segments.map((seg) =>
              seg.strokeLength > 0 ? (
                <circle
                  key={seg.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${seg.strokeLength} ${circumference}`}
                  strokeDashoffset={seg.strokeDashoffset}
                />
              ) : null
            )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold text-slate-900 tabular-nums">
            {total}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {totalLabel}
          </span>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5 w-full">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span className="truncate text-slate-600">{seg.label}</span>
            </div>
            <span className="font-semibold text-slate-900 tabular-nums">
              {seg.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
