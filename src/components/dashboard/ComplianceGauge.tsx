import { ComplianceGaugeProps } from "@/types/validation";

const SIZE_CONFIG = {
  sm: { size: 80, strokeWidth: 6, fontSize: "text-lg" },
  md: { size: 120, strokeWidth: 8, fontSize: "text-2xl" },
  lg: { size: 160, strokeWidth: 10, fontSize: "text-4xl" },
};

function getGaugeColor(rate: number): string {
  if (rate >= 80) return "#22c55e";
  if (rate >= 50) return "#f59e0b";
  return "#ef4444";
}

function getRateLabel(rate: number): string {
  if (rate >= 80) return "양호";
  if (rate >= 50) return "보통";
  return "미흡";
}

export function ComplianceGauge({ rate, size = "md" }: ComplianceGaugeProps) {
  const config = SIZE_CONFIG[size];
  const clampedRate = Math.max(0, Math.min(100, rate));
  const radius = (config.size - config.strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedRate / 100) * circumference;
  const color = getGaugeColor(clampedRate);
  const label = getRateLabel(clampedRate);
  const center = config.size / 2;

  return (
    <div
      className="flex flex-col items-center gap-2"
      role="img"
      aria-label={`SDD 준수율: ${clampedRate}% (${label})`}
    >
      <div className="relative inline-flex items-center justify-center">
        <svg
          width={config.size}
          height={config.size}
          viewBox={`0 0 ${config.size} ${config.size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={config.strokeWidth}
            className="text-secondary"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={config.strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold leading-none ${config.fontSize}`} style={{ color }}>
            {clampedRate}%
          </span>
          {size !== "sm" && (
            <span className="text-xs text-muted-foreground mt-0.5">{label}</span>
          )}
        </div>
      </div>
      <p className="text-sm font-medium text-center">전체 준수율</p>
    </div>
  );
}
