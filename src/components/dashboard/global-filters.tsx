
// src/components/dashboard/global-filters.tsx
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { ChevronsUpDown, Pin, PinOff, Filter } from 'lucide-react';
import type { AnalysisMode } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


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
  
  const [isOpen, setIsOpen] = useState(false);
  const [tempSelection, setTempSelection] = useState<string[]>(selectedBusinessTypes);
  const [searchQuery, setSearchQuery] = useState("");

  const [isPinned, setIsPinned] = useState(false);
  const [isMouseOver, setIsMouseOver] = useState(false);

  useEffect(() => {
    // When popover opens, sync temp state with global state.
    // Also reset search query.
    if (isOpen) {
      setTempSelection(selectedBusinessTypes);
      setSearchQuery("");
    }
  }, [isOpen, selectedBusinessTypes]);

  const filteredBusinessTypes = useMemo(() => 
    businessTypes.filter(bt => bt.toLowerCase().includes(searchQuery.toLowerCase())),
    [businessTypes, searchQuery]
  );

  const handleSelectAll = () => setTempSelection(businessTypes);
  const handleDeselectAll = () => setTempSelection([]);
  
  const handleInvertSelection = () => {
    const newSelectionSet = new Set(tempSelection);
    for (const item of filteredBusinessTypes) {
        if (newSelectionSet.has(item)) {
            newSelectionSet.delete(item);
        } else {
            newSelectionSet.add(item);
        }
    }
    setTempSelection(Array.from(newSelectionSet));
  };
  
  const handleConfirm = () => {
    setSelectedBusinessTypes(tempSelection);
    setIsOpen(false);
  };

  const handleCancel = () => {
    setIsOpen(false);
  };
  
  const isVisible = isPinned || isMouseOver;

  if (!currentPeriodId) return null;

  return (
    <div 
      className="sticky top-16 z-30 bg-background/90 backdrop-blur-sm -mx-8 px-8 border-b transition-all duration-300 ease-in-out"
      onMouseEnter={() => setIsMouseOver(true)}
      onMouseLeave={() => setIsMouseOver(false)}
    >
      <div className="relative h-14">
          {/* Collapsed Hint View */}
          <div className={cn(
              "absolute inset-0 flex items-center justify-center transition-opacity duration-300",
              isVisible ? "opacity-0 pointer-events-none" : "opacity-100"
          )}>
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <span className="text-sm text-muted-foreground font-medium">全局筛选配置</span>
          </div>

          {/* Expanded Filters View */}
          <div className={cn(
              "absolute inset-0 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-center transition-opacity duration-300",
              isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="space-y-1">
              <Label className="text-xs">当前周期</Label>
              <Select value={currentPeriodId} onValueChange={setPeriod} disabled={periods.length === 0}>
                <SelectTrigger className="h-9"><SelectValue placeholder="选择周期" /></SelectTrigger>
                <SelectContent>
                  {periods.map(period => (
                    <SelectItem key={period.id} value={period.id}>{period.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1">
              <Label className="text-xs">对比周期</Label>
              <Select value={comparePeriodId || ''} onValueChange={setComparePeriod} disabled={analysisMode !== 'comparison'}>
                <SelectTrigger className="h-9"><SelectValue placeholder="选择周期" /></SelectTrigger>
                <SelectContent>
                  {periods.map(period => (
                    <SelectItem key={period.id} value={period.id} disabled={period.id === currentPeriodId}>{period.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
                <Label className="text-xs">业务类型</Label>
                 <Popover open={isOpen} onOpenChange={setIsOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between h-9" disabled={businessTypes.length === 0}>
                      <span className="truncate">
                        {selectedBusinessTypes.length === 0 ? "所有业务类型" : 
                        selectedBusinessTypes.length === businessTypes.length ? "所有业务类型" : 
                        `${selectedBusinessTypes.length} 个已选`}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <div className="p-2 border-b">
                      <Input 
                        placeholder="搜索业务类型..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <div className="p-2 border-b flex justify-between">
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleSelectAll}>全选</Button>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleInvertSelection}>反选</Button>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={handleDeselectAll}>清空</Button>
                    </div>
                    <ScrollArea className="h-64">
                        <div className="p-2 space-y-1">
                        {filteredBusinessTypes.length > 0 ? filteredBusinessTypes.map((line) => (
                            <div key={line} className="flex items-center space-x-2 p-1 rounded-md hover:bg-muted">
                            <Checkbox
                                id={`temp-${line}`}
                                checked={tempSelection.includes(line)}
                                onCheckedChange={(checked) => {
                                setTempSelection(current => 
                                    checked
                                    ? [...current, line]
                                    : current.filter(id => id !== line)
                                );
                                }}
                            />
                            <Label htmlFor={`temp-${line}`} className="text-sm font-normal flex-1 cursor-pointer">
                                {line}
                            </Label>
                            </div>
                        )) : <p className="text-sm text-center text-muted-foreground p-4">无匹配结果</p>}
                        </div>
                    </ScrollArea>
                     <div className="p-2 border-t flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={handleCancel}>取消</Button>
                        <Button size="sm" onClick={handleConfirm}>确认</Button>
                    </div>
                  </PopoverContent>
                </Popover>
            </div>

            <div className="space-y-1">
                <Label className="text-xs">分析模式</Label>
                <RadioGroup
                  value={analysisMode}
                  onValueChange={(v) => setAnalysisMode(v as AnalysisMode)}
                  className="flex items-center space-x-4 h-9"
                >
                  <div className="flex items-center space-x-1">
                    <RadioGroupItem value="ytd" id="ytd" />
                    <Label htmlFor="ytd" className="font-normal text-sm cursor-pointer">年累计</Label>
                  </div>
                  <div className="flex items-center space-x-1">
                    <RadioGroupItem value="pop" id="pop" />
                    <Label htmlFor="pop" className="font-normal text-sm cursor-pointer">当周</Label>
                  </div>
                  <div className="flex items-center space-x-1">
                    <RadioGroupItem value="comparison" id="comparison" />
                    <Label htmlFor="comparison" className="font-normal text-sm cursor-pointer">对比</Label>
                  </div>
                </RadioGroup>
            </div>
          </div>
          
          <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className={cn(
                            "absolute top-1/2 -right-1 -translate-y-1/2 h-7 w-7 text-muted-foreground transition-opacity",
                            (isMouseOver || isPinned) ? 'opacity-100' : 'opacity-0'
                        )}
                        onClick={() => setIsPinned(!isPinned)}
                    >
                        {isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isPinned ? '取消固定筛选器' : '固定筛选器'}</p>
                </TooltipContent>
            </Tooltip>
          </TooltipProvider>
      </div>
    </div>
  );
}
