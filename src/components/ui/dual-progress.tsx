// src/components/ui/dual-progress.tsx
"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface DualProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  barColor?: string;
}

const DualProgress = React.forwardRef<HTMLDivElement, DualProgressProps>(
  ({ className, value, barColor, ...props }, ref) => {
    // Value is a percentage, e.g., 85 for 85%
    const progressPercentage = value;

    return (
      <div
        ref={ref}
        className={cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-secondary",
          className
        )}
        {...props}
      >
        {/* Target Marker at 100% */}
        <div 
            className="absolute top-0 h-full w-0.5 bg-foreground/50 z-10"
            style={{ left: '100%' }}
        />
        
        {/* Value Bar */}
        <div
          className="h-full w-full flex-1 transition-all"
          style={{ 
              width: `${progressPercentage}%`,
              backgroundColor: barColor || 'hsl(var(--primary))' 
            }}
        />
      </div>
    )
  }
)
DualProgress.displayName = "DualProgress"

export { DualProgress }
