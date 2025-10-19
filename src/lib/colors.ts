// src/lib/colors.ts
import type { Kpi } from './kpi-config';
import { KPIS } from './kpi-config';
import type { KpiKey, KpiValues, LossRatioStatus, PremiumProgressStatus } from './types';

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
    const lightness = lerp(60, 40, t); // Lighter (60) to darker (40)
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

        case 'premium_time_progress_achievement_rate':
            if (value >= 105) return 'excellent'; // Progress is >5% ahead of schedule
            if (value >= 98) return 'healthy';   // Progress is close to schedule (-2% to +5%)
            if (value >= 90) return 'warning';   // Progress is falling behind (-10% to -2%)
            return 'danger';                     // Progress is significantly behind (<-10%)

        default:
            return 'neutral';
    }
}


/**
 * Determines the status of a business type based on its loss ratio.
 * Implements the 5-color scale from the Thematic Analysis requirement.
 * @param lossRatio - The loss ratio (e.g., 75 for 75%).
 * @returns A status string.
 */
export const getLossRatioStatus = (lossRatio: number | undefined): LossRatioStatus => {
  if (lossRatio === undefined || !isFinite(lossRatio)) return 'neutral';

  if (lossRatio < 68) return 'excellent';
  if (lossRatio <= 72) return 'healthy';
  if (lossRatio <= 76) return 'warning';
  if (lossRatio <= 80) return 'danger';
  return 'high_danger';
};

/**
 * Generates a dynamic HSL color for the Loss Ratio progress bars.
 * Applies the brightness logic: better is darker for good states, worse is darker for bad states.
 * @param lossRatio The loss ratio value (e.g., 75 for 75%).
 * @returns An HSL color string.
 */
export const getDynamicColorByLossRatio = (lossRatio: number | undefined): string => {
    if (lossRatio === undefined || !isFinite(lossRatio)) return 'hsl(210, 10%, 80%)';

    const saturation = 65;

    // < 68%: Excellent (Green) - lower is better (darker)
    if (lossRatio < 68) {
        const t = Math.max(0, (lossRatio - 58) / (68 - 58));
        const lightness = lerp(35, 55, t); // from dark to light
        return `hsl(120, ${saturation}%, ${lightness.toFixed(0)}%)`;
    }
    // [68%, 72%]: Healthy (Blue) - lower is better (darker)
    if (lossRatio <= 72) {
        const t = (lossRatio - 68) / (72 - 68);
        const lightness = lerp(45, 60, t); // from dark to light
        return `hsl(210, ${saturation}%, ${lightness.toFixed(0)}%)`;
    }
    // (72%, 76%]: Warning (Orange) - higher is worse (darker)
    if (lossRatio <= 76) {
        const t = (lossRatio - 72) / (76 - 72);
        const lightness = lerp(60, 48, t); // from light to dark
        return `hsl(35, ${saturation + 10}%, ${lightness.toFixed(0)}%)`;
    }
    // (76%, 80%]: Danger (Red) - higher is worse (darker)
    if (lossRatio <= 80) {
        const t = (lossRatio - 76) / (80 - 76);
        const lightness = lerp(60, 45, t); // from light to dark
        return `hsl(0, ${saturation + 5}%, ${lightness.toFixed(0)}%)`;
    }
    // > 80%: High Danger (Purple) - higher is worse (darker)
    const t = Math.min(1, (lossRatio - 80) / 15);
    const lightness = lerp(55, 35, t); // from light to dark
    return `hsl(300, ${saturation}%, ${lightness.toFixed(0)}%)`;
};


/**
 * Determines the status based on premium time progress achievement rate.
 * @param progressRate - The achievement rate (e.g., 95 for 95%).
 * @returns A status string.
 */
export const getPremiumProgressStatus = (progressRate: number | undefined): PremiumProgressStatus => {
  if (progressRate === undefined || !isFinite(progressRate)) return 'neutral';

  if (progressRate > 110) return 'excellent';
  if (progressRate >= 100) return 'healthy';
  if (progressRate >= 90) return 'warning';
  if (progressRate >= 80) return 'danger';
  return 'high_danger';
};

/**
 * Generates a dynamic HSL color for the Premium Progress bars.
 * @param progressRate The progress rate value (e.g., 95 for 95%).
 * @returns An HSL color string.
 */
export const getDynamicColorByPremiumProgress = (progressRate: number | undefined): string => {
    if (progressRate === undefined || !isFinite(progressRate)) return 'hsl(210, 10%, 80%)';

    const saturation = 65;

    // > 110%: Excellent (Green) - higher is better (darker)
    if (progressRate > 110) {
        const t = Math.min(1, (progressRate - 110) / 10); // Normalize up to 120%
        const lightness = lerp(55, 35, t); // light to dark
        return `hsl(120, ${saturation}%, ${lightness.toFixed(0)}%)`;
    }
    // [100%, 110%]: Healthy (Blue) - higher is better (darker)
    if (progressRate >= 100) {
        const t = (progressRate - 100) / (110 - 100);
        const lightness = lerp(60, 45, t); // light to dark
        return `hsl(210, ${saturation}%, ${lightness.toFixed(0)}%)`;
    }
    // [90%, 100%): Warning (Orange) - lower is worse (darker)
    if (progressRate >= 90) {
        const t = (progressRate - 90) / (100 - 90);
        const lightness = lerp(48, 60, t); // dark to light
        return `hsl(35, ${saturation + 10}%, ${lightness.toFixed(0)}%)`;
    }
    // [80%, 90%): Danger (Red) - lower is worse (darker)
    if (progressRate >= 80) {
        const t = (progressRate - 80) / (90 - 80);
        const lightness = lerp(45, 60, t); // dark to light
        return `hsl(0, ${saturation + 5}%, ${lightness.toFixed(0)}%)`;
    }
    // < 80%: High Danger (Purple) - lower is worse (darker)
    const t = Math.max(0, (progressRate - 70) / (80 - 70));
    const lightness = lerp(35, 55, t); // dark to light
    return `hsl(300, ${saturation}%, ${lightness.toFixed(0)}%)`;
};
