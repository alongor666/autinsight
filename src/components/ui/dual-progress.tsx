// src/components/ui/dual-progress.tsx
"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface DualProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  target: number;
  barColor?: string;
}

const DualProgress = React.forwardRef<HTMLDivElement, DualProgressProps>(
  ({ className, value, target, barColor, ...props }, ref) => {
    const progressPercentage = target > 0 ? (value / target) * 100 : 0;

    return (
      <div
        ref={ref}
        className={cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
          className
        )}
        {...props}
      >
        {/* Target Marker */}
        <div 
            className="absolute top-0 h-full w-0.5 bg-foreground/50 z-10"
            style={{ left: '100%' }}
        />
        
        {/* Value Bar */}
        <div
          className="h-full w-full flex-1 transition-all"
          style={{ 
              width: `${Math.min(progressPercentage, 100)}%`,
              backgroundColor: barColor || 'hsl(var(--primary))' 
            }}
        />
      </div>
    )
  }
)
DualProgress.displayName = "DualProgress"

export { DualProgress }
