import { cn } from '@/lib/utils';
import {
  CHART_COLORS,
  formatChartValue,
  type ChartDataPoint,
} from './chart.types';

interface DonutChartProps {
  data: ChartDataPoint[];
  ariaLabel: string;
  centerLabel?: string;
  className?: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DonutChart({
  data,
  ariaLabel,
  centerLabel = 'Total',
  className,
}: DonutChartProps) {
  const total = data.reduce((sum, point) => sum + Math.max(0, point.value), 0);
  let offset = 0;

  return (
    <div className={cn('flex flex-col items-center gap-5 sm:flex-row', className)}>
      <svg
        aria-label={ariaLabel}
        className="w-40 shrink-0"
        role="img"
        viewBox="0 0 120 120"
      >
        <circle
          className="stroke-muted"
          cx="60"
          cy="60"
          fill="none"
          r={RADIUS}
          strokeWidth="14"
        />
        {total > 0 &&
          data.map((point, index) => {
            const value = Math.max(0, point.value);
            const segmentLength = (value / total) * CIRCUMFERENCE;
            const segmentOffset = offset;
            offset += segmentLength;

            if (value === 0) return null;

            return (
              <circle
                key={`${point.label}-${index}`}
                className={CHART_COLORS[point.color ?? 'primary'].stroke}
                cx="60"
                cy="60"
                fill="none"
                r={RADIUS}
                strokeDasharray={`${segmentLength} ${CIRCUMFERENCE - segmentLength}`}
                strokeDashoffset={-segmentOffset}
                strokeWidth="14"
                transform="rotate(-90 60 60)"
              >
                <title>{`${point.label}: ${formatChartValue(value)}`}</title>
              </circle>
            );
          })}
        <text
          className="fill-foreground"
          fontSize="18"
          fontWeight="700"
          textAnchor="middle"
          x="60"
          y="58"
        >
          {formatChartValue(total)}
        </text>
        <text
          className="fill-muted-foreground"
          fontSize="9"
          textAnchor="middle"
          x="60"
          y="73"
        >
          {centerLabel}
        </text>
      </svg>

      <ul className="w-full space-y-3">
        {data.map((point, index) => {
          const color = CHART_COLORS[point.color ?? 'primary'];
          const percentage =
            total > 0 ? Math.round((Math.max(0, point.value) / total) * 100) : 0;

          return (
            <li
              key={`${point.label}-${index}`}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={cn('h-2.5 w-2.5 shrink-0 rounded-full', color.background)}
                />
                <span className="truncate">{point.label}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums text-foreground">
                {formatChartValue(point.value)}
                <span className="ml-1 text-xs text-muted-foreground">
                  ({percentage}%)
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
