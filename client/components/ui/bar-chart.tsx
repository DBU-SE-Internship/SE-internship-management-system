import { cn } from '@/lib/utils';
import {
  CHART_COLORS,
  formatChartValue,
  getChartScale,
  type ChartDataPoint,
} from './chart.types';

interface BarChartProps {
  data: ChartDataPoint[];
  ariaLabel: string;
  className?: string;
}

const WIDTH = 640;
const HEIGHT = 300;
const MARGIN = { top: 34, right: 16, bottom: 56, left: 48 };
const TICK_COUNT = 4;

export function BarChart({ data, ariaLabel, className }: BarChartProps) {
  if (data.length === 0) {
    return (
      <p className={cn('py-10 text-center text-sm text-muted-foreground', className)}>
        No data to display.
      </p>
    );
  }

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const scale = getChartScale(
    Math.max(...data.map((point) => Math.max(0, point.value))),
    TICK_COUNT
  );
  const { maximum } = scale;
  const slotWidth = plotWidth / data.length;
  const barWidth = Math.min(56, slotWidth * 0.58);

  return (
    <svg
      aria-label={ariaLabel}
      className={cn('h-auto w-full overflow-visible', className)}
      role="img"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      {Array.from({ length: scale.tickCount + 1 }, (_, index) => {
        const ratio = index / scale.tickCount;
        const y = MARGIN.top + plotHeight * ratio;
        const tickValue = Math.round(maximum * (1 - ratio));

        return (
          <g key={index}>
            <line
              className="stroke-border"
              strokeDasharray="3 5"
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y}
              y2={y}
            />
            <text
              className="fill-muted-foreground"
              fontSize="11"
              textAnchor="end"
              x={MARGIN.left - 8}
              y={y + 4}
            >
              {formatChartValue(tickValue)}
            </text>
          </g>
        );
      })}

      {data.map((point, index) => {
        const value = Math.max(0, point.value);
        const barHeight = (value / maximum) * plotHeight;
        const x = MARGIN.left + slotWidth * index + (slotWidth - barWidth) / 2;
        const y = MARGIN.top + plotHeight - barHeight;
        const color = CHART_COLORS[point.color ?? 'primary'];

        return (
          <g key={`${point.label}-${index}`}>
            <rect
              className={cn(color.fill, 'transition-[height,y]')}
              height={barHeight}
              rx="5"
              width={barWidth}
              x={x}
              y={y}
            >
              <title>{`${point.label}: ${formatChartValue(value)}`}</title>
            </rect>
            <text
              className="fill-foreground"
              fontSize="12"
              fontWeight="600"
              textAnchor="middle"
              x={x + barWidth / 2}
              y={Math.max(MARGIN.top - 8, y - 8)}
            >
              {formatChartValue(value)}
            </text>
            <text
              className="fill-muted-foreground"
              fontSize="11"
              textAnchor="middle"
              x={x + barWidth / 2}
              y={HEIGHT - MARGIN.bottom + 22}
            >
              {point.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
