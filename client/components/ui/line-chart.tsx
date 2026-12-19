import { cn } from '@/lib/utils';
import {
  formatChartValue,
  getChartScale,
  type ChartDataPoint,
} from './chart.types';

interface LineChartProps {
  data: ChartDataPoint[];
  ariaLabel: string;
  className?: string;
}

const WIDTH = 640;
const HEIGHT = 280;
const MARGIN = { top: 28, right: 18, bottom: 48, left: 48 };
const TICK_COUNT = 4;

export function LineChart({ data, ariaLabel, className }: LineChartProps) {
  if (data.length === 0) {
    return (
      <p className={cn('py-10 text-center text-sm text-muted-foreground', className)}>
        No trend data is available.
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
  const points = data.map((point, index) => ({
    x:
      data.length === 1
        ? MARGIN.left + plotWidth / 2
        : MARGIN.left + (plotWidth * index) / (data.length - 1),
    y:
      MARGIN.top +
      plotHeight -
      (Math.max(0, point.value) / maximum) * plotHeight,
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');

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

      <path
        className="fill-primary/10"
        d={`${linePath} L ${points[points.length - 1].x} ${MARGIN.top + plotHeight} L ${points[0].x} ${MARGIN.top + plotHeight} Z`}
      />
      <path
        className="fill-none stroke-primary"
        d={linePath}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />

      {data.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle
            className="fill-primary stroke-card"
            cx={points[index].x}
            cy={points[index].y}
            r="5"
            strokeWidth="2"
          >
            <title>{`${point.label}: ${formatChartValue(point.value)}`}</title>
          </circle>
          <text
            className="fill-muted-foreground"
            fontSize="11"
            textAnchor="middle"
            x={points[index].x}
            y={HEIGHT - MARGIN.bottom + 22}
          >
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
