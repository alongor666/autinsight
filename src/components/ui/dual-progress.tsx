// src/components/ui/dual-progress.tsx
"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { safeDivide } from "@/lib/data"

interface DualProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  target: number;
  barColor?: string;
}

const DualProgress = React.forwardRef<HTMLDivElement, DualProgressProps>(
  ({ className, value, target, barColor, ...props }, ref) => {
    
    // Determine the max value for the bar's scale, giving some headroom.
    const visualMax = Math.max(value, target) * 1.25;
    if (visualMax === 0) {
        return (
             <div
                ref={ref}
                className={cn(
                "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
                className
                )}
                {...props}
            />
        )
    }
    
    const valueWidth = safeDivide(value, visualMax) * 100;
    const targetPosition = safeDivide(target, visualMax) * 100;

    return (
      <div
        ref={ref}
        className={cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
          className
        )}
        {...props}
      >
        {/* Value Bar */}
        <div
          className="h-full flex-1 transition-all"
          style={{ 
              width: `${valueWidth}%`,
              backgroundColor: barColor || 'hsl(var(--primary))' 
            }}
        />

        {/* Target Marker */}
        <div 
            className="absolute top-0 h-full w-0.5 bg-foreground/50 z-10"
            style={{ left: `${targetPosition}%` }}
        />
      </div>
    )
  }
)
DualProgress.displayName = "DualProgress"

export { DualProgress }
