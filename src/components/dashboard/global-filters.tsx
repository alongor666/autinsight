// src/components/dashboard/global-filters.tsx
"use client";

import { useState, useEffect } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown } from 'lucide-react';
import type { AnalysisMode } from '@/lib/types';

export default function GlobalFilters() {
  const {
    periods,
    businessTypes,
    currentPeriodId,
    comparePeriodId,
    analysisMode,
    selectedBusinessTypes,
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
  } = useDashboard();
  
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  if (!currentPeriodId) return null;

  return (
    <div className="sticky top-16 z-30 bg-background/90 backdrop-blur-sm -mx-8 px-8 py-3 border-b">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        {/* Period Selectors */}
        <div className="flex items-center gap-4">
          <Select value={currentPeriodId} onValueChange={setPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="选择当前周期" />
            </SelectTrigger>
            <SelectContent>
              {periods.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
          
          <span className="text-muted-foreground">对比</span>
          
          <Select value={comparePeriodId || ''} onValueChange={setComparePeriod} disabled={analysisMode !== 'comparison'}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="选择对比周期" />
            </SelectTrigger>
            <SelectContent>
              {periods.map(p => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Analysis Mode */}
        <RadioGroup value={analysisMode} onValueChange={(v) => setAnalysisMode(v as AnalysisMode)} className="flex items-center gap-4">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="ytd" id="ytd" />
            <Label htmlFor="ytd" className="font-normal">年累计 YTD</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="pop" id="pop" />
            <Label htmlFor="pop" className="font-normal">当期 PoP</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="comparison" id="comparison" />
            <Label htmlFor="comparison" className="font-normal">自定义对比</Label>
          </div>
        </RadioGroup>

        {/* Business Type Selector */}
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" role="combobox" aria-expanded={isPopoverOpen} className="w-64 justify-between">
              {selectedBusinessTypes.length === 0 
                ? "所有业务类型" 
                : selectedBusinessTypes.length === 1
                ? selectedBusinessTypes[0]
                : `${selectedBusinessTypes.length} 个业务类型已选`}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-0">
            <Command>
              <CommandInput placeholder="搜索业务类型..." />
              <CommandList>
                <CommandEmpty>未找到业务类型。</CommandEmpty>
                <CommandGroup>
                  {businessTypes.map((bt) => (
                    <CommandItem
                      key={bt}
                      value={bt}
                      onSelect={(currentValue) => {
                        const newSelection = selectedBusinessTypes.includes(bt)
                          ? selectedBusinessTypes.filter(item => item !== bt)
                          : [...selectedBusinessTypes, bt];
                        setSelectedBusinessTypes(newSelection);
                      }}
                    >
                      <Check
                        className={`mr-2 h-4 w-4 ${selectedBusinessTypes.includes(bt) ? "opacity-100" : "opacity-0"}`}
                      />
                      {bt}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
              <div className="p-2 border-t mt-1 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setSelectedBusinessTypes([])}>清空</Button>
                <Button variant="default" size="sm" onClick={() => setSelectedBusinessTypes(businessTypes)}>全选</Button>
              </div>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
