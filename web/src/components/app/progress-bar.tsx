export function ProgressBar({
  label,
  value,
  total,
  showRatio = true,
  className,
}: {
  label: string;
  value: number;
  total: number;
  showRatio?: boolean;
  className?: string;
}) {
  const safeTotal = Math.max(total, 0);
  const safeValue = Math.min(Math.max(value, 0), safeTotal);
  const percent = safeTotal === 0 ? 0 : Math.round((safeValue / safeTotal) * 100);

  return (
    <div className={className}>
      {showRatio ? (
        <div className="mb-1.5 flex items-center justify-between gap-4 text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span data-metric className="font-medium">
            {safeValue} / {safeTotal} · {percent}%
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={safeValue}
        className="bg-surface-sunken h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className="bg-accent-line h-full rounded-full transition-[width] duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
