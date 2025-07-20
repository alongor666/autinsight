// src/lib/colors.ts
import type { Kpi } from './kpi-config';
import { KPIS } from './kpi-config';
import type { KpiKey, KpiValues } from './types';

const lerp = (start: number, end: number, t: number) => start * (1 - t) + end * t;

/**
 * Generates a dynamic color based on the Variable Cost Ratio (VCR).
 * Implements the 5-color scale defined in PRD §6.1.1.
 * @param vcr - The Variable Cost Ratio (e.g., 85 for 85%).
 * @returns An HSL color string.
 */
export function getDynamicColorByVCR(vcr: number | null | undefined): string {
  if (vcr === null || vcr === undefined || !isFinite(vcr)) {
    return 'hsl(210, 10%, 80%)'; // Neutral grey for invalid data
  }

  const saturation = 70;

  // <= 85%: Healthy (Green) - lower VCR is better (darker)
  if (vcr <= 85) {
    const t = Math.max(0, (vcr - 70) / (85 - 70)); // Normalize between 70% and 85%
    const lightness = lerp(35, 55, t); // Darker (35) to lighter (55)
    return `hsl(120, ${saturation}%, ${lightness.toFixed(0)}%)`;
  }
  
  // (85%, 90%]: Safe (Blue) - VCR closer to 85% is better (darker)
  if (vcr <= 90) {
    const t = (vcr - 85) / (90 - 85);
    const lightness = lerp(45, 60, t); // Darker (45) to lighter (60)
    return `hsl(220, ${saturation}%, ${lightness.toFixed(0)}%)`;
  }

  // (90%, 94%]: Warning (Yellow) - higher VCR is worse (darker)
  if (vcr <= 94) {
    const t = (vcr - 90) / (94 - 90);
    const lightness = lerp(60, 45, t); // Lighter (60) to darker (45)
    return `hsl(50, ${saturation}%, ${lightness.toFixed(0)}%)`;
  }

  // (94%, 100%]: Dangerous (Red) - higher VCR is worse (darker)
  if (vcr <= 100) {
    const t = (vcr - 94) / (100 - 94);
    const lightness = lerp(60, 45, t); // Lighter (60) to darker (45)
    return `hsl(0, ${saturation}%, ${lightness.toFixed(0)}%)`;
  }

  // > 100%: Loss (Purple/Magenta) - higher VCR is worse (darker)
  const t = Math.min(1, (vcr - 100) / 15); // Normalize up to 115% VCR
  const lightness = lerp(55, 35, t); // Lighter (55) to darker (35)
  return `hsl(300, ${saturation}%, ${lightness.toFixed(0)}%)`;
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
  let colorClass = 'text-foreground';

  // The logic is to highlight when a "bad" metric's share is disproportionately high
  // compared to a "good" metric's share.
  const isOuterGood = outerKpi.positiveChangeIs === 'increase';
  const isInnerBad = innerKpi.positiveChangeIs === 'decrease';

  // High-risk scenario: Inner metric is bad, outer is good.
  // Example: Inner is total_loss_amount, outer is premium_written.
  if (isInnerBad && isOuterGood) {
    // Highlight if inner contribution is 20% larger than outer and is a meaningful portion (e.g., > 10%).
    if (innerValue > outerValue * 1.2 && innerValue > 10) {
      return 'text-destructive';
    }
  }
  
  return colorClass;
}

type KpiStatus = 'excellent' | 'healthy' | 'warning' | 'danger' | 'neutral';

/**
 * Determines the status of a KPI card based on its value and pre-defined thresholds.
 * @param kpiId The ID of the KPI.
 * @param kpis The full set of current KPI values.
 * @returns A status string.
 */
export function getKpiCardStatus(kpiId: KpiKey, kpis: KpiValues): KpiStatus {
    const value = kpis[kpiId];
    if (value === null || value === undefined || !isFinite(value)) return 'neutral';

    switch (kpiId) {
        case 'variable_cost_ratio':
            if (value <= 85) return 'excellent';
            if (value <= 90) return 'healthy';
            if (value <= 94) return 'warning';
            return 'danger';
        
        case 'marginal_contribution_ratio':
            if (value >= 15) return 'excellent';
            if (value >= 10) return 'healthy';
            if (value >= 6) return 'warning';
            return 'danger';

        case 'loss_ratio':
             if (value <= 60) return 'excellent';
             if (value <= 70) return 'healthy';
             if (value <= 80) return 'warning';
             return 'danger';

        case 'premium_achievement_rate':
            const timeProgress = kpis.time_progress;
            if (timeProgress === null || timeProgress === undefined) return 'neutral';
            
            const diff = value - timeProgress;
            
            if (diff >= 5) return 'excellent';    // 达成率超过时间进度5个点及以上
            if (diff >= -2) return 'healthy';     // 达成率紧跟或略微落后时间进度
            if (diff >= -10) return 'warning';    // 达成率落后时间进度超过2个点
            return 'danger';                      // 达成率严重落后时间进度

        default:
            return 'neutral';
    }
}
