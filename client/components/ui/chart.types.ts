export type ChartColor = 'primary' | 'secondary' | 'muted' | 'danger';

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: ChartColor;
}

export const CHART_COLORS: Record<
  ChartColor,
  { fill: string; stroke: string; background: string }
> = {
  primary: {
    fill: 'fill-primary',
    stroke: 'stroke-primary',
    background: 'bg-primary',
  },
  secondary: {
    fill: 'fill-secondary',
    stroke: 'stroke-secondary',
    background: 'bg-secondary',
  },
  muted: {
    fill: 'fill-muted-foreground',
    stroke: 'stroke-muted-foreground',
    background: 'bg-muted-foreground',
  },
  danger: {
    fill: 'fill-destructive',
    stroke: 'stroke-destructive',
    background: 'bg-destructive',
  },
};

export function formatChartValue(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function getChartScale(
  maximumValue: number,
  desiredTickCount: number
): { maximum: number; tickCount: number } {
  const maximum = Math.max(0, maximumValue);
  if (maximum === 0) return { maximum: 1, tickCount: 1 };

  const tickStep = Math.max(1, Math.ceil(maximum / desiredTickCount));
  const tickCount = Math.ceil(maximum / tickStep);
  return { maximum: tickStep * tickCount, tickCount };
}
