// src/lib/colors.ts
import { Kpi, KPIS } from './kpi-config';

/**
 * Generates a dynamic color based on the Variable Cost Ratio (VCR).
 * Colors range from green (low VCR) to red/purple (high VCR).
 * @param vcr - The Variable Cost Ratio (e.g., 85 for 85%).
 * @returns An HSL color string.
 */
export function getDynamicColorByVCR(vcr: number | null | undefined): string {
  if (vcr === null || vcr === undefined || !isFinite(vcr)) {
    return 'hsl(210, 10%, 80%)'; // Neutral grey for invalid data
  }

  // Clamp VCR for color calculation, e.g., between 50% and 120%
  const lowerBound = 70;
  const upperBound = 110;
  const clampedVCR = Math.max(lowerBound, Math.min(vcr, upperBound));

  // Map VCR to hue value. Green (120) -> Yellow (60) -> Red (0)
  const hue = 120 - ((clampedVCR - lowerBound) / (upperBound - lowerBound)) * 120;
  
  // High VCRs get more saturation
  const saturation = 50 + (vcr - lowerBound) / (upperBound - lowerBound) * 50;
  const clampedSaturation = Math.min(100, Math.max(40, saturation));

  return `hsl(${hue.toFixed(0)}, ${clampedSaturation.toFixed(0)}%, 50%)`;
}

/**
 * Dynamically colors the legend text in the ratio chart based on risk.
 * @param outerValue - The percentage value for the outer ring metric.
 * @param innerValue - The percentage value for the inner ring metric.
 * @param outerKpi - The KPI object for the outer ring.
 * @param innerKpi - The KPI object for the inner ring.
 * @returns A Tailwind CSS color class string.
 */
export function getDynamicColorForDonutLegend(
  outerValue: number,
  innerValue: number,
  outerKpi: Kpi,
  innerKpi: Kpi
): string {
  // Default color
  let colorClass = 'text-muted-foreground';

  const isOuterGood = outerKpi.positiveChangeIs === 'increase';
  const isInnerGood = innerKpi.positiveChangeIs === 'increase';

  // Example heuristic: If inner ring is "bad" and outer ring is "good"
  // and the "bad" thing's share is significantly larger, highlight it.
  // E.g., loss_ratio (bad) vs premium_written (good)
  if (!isInnerGood && isOuterGood) {
    if (innerValue > outerValue * 1.2 && innerValue > 10) {
      colorClass = 'text-destructive font-bold';
    }
  }

  return colorClass;
}
