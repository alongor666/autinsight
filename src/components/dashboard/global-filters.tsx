// src/components/dashboard/global-filters.tsx
"use client";

import { useState, useEffect, useMemo } from 'react';
import { useDashboard } from '@/hooks/use-dashboard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
  
  const [isOpen, setIsOpen] = useState(false);
  const [tempSelection, setTempSelection] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Sync temp state with global state when the popover is opened
  useEffect(() => {
    if (isOpen) {
      setTempSelection(selectedBusinessTypes);
      setSearchQuery("");
    }
  }, [isOpen, selectedBusinessTypes]);

  // --- Core Selection Logic ---
  const handleSelect = (value: string) => {
    setTempSelection(current => 
      current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value]
    );
  };
  
  const handleSelectAll = () => setTempSelection(businessTypes);
  const handleDeselectAll = () => setTempSelection([]);
  
  const filteredBusinessTypes = useMemo(
    () => businessTypes.filter(bt => bt.toLowerCase().includes(searchQuery.toLowerCase())),
    [businessTypes, searchQuery]
  );
  
  const handleInvertSelection = () => {
    const visibleSet = new Set(filteredBusinessTypes);
    // 1. Find items that are currently selected but hidden by the search filter
    const hiddenSelectedItems = tempSelection.filter(item => !visibleSet.has(item));
    // 2. Find items that are currently visible but are NOT selected
    const visibleUnselectedItems = filteredBusinessTypes.filter(item => !tempSelection.includes(item));
    // 3. The new selection is the combination of these two sets
    setTempSelection([...hiddenSelectedItems, ...visibleUnselectedItems]);
  };


  // --- Apply/Cancel Logic ---
  const handleApply = () => {
    setSelectedBusinessTypes(tempSelection);
    setIsOpen(false);
  };
  
  const handleCancel = () => {
    setIsOpen(false);
  };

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
            <SelectTrigger className="w-48" disabled={analysisMode !== 'comparison'}>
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
            <Label htmlFor="ytd" className="font-normal cursor-pointer">年累计</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="pop" id="pop" />
            <Label htmlFor="pop" className="font-normal cursor-pointer">当周</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="comparison" id="comparison" />
            <Label htmlFor="comparison" className="font-normal cursor-pointer">自定义对比</Label>
          </div>
        </RadioGroup>

        {/* Business Type Selector */}
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" role="combobox" aria-expanded={isOpen} className="w-64 justify-between">
              {selectedBusinessTypes.length === 0 
                ? "所有业务类型" 
                : selectedBusinessTypes.length === businessTypes.length
                ? "所有业务类型"
                : selectedBusinessTypes.length === 1
                ? selectedBusinessTypes[0]
                : `${selectedBusinessTypes.length} 个业务类型已选`}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-0">
            <Command>
              <CommandInput 
                placeholder="搜索业务类型..."
                value={searchQuery}
                onValueChange={setSearchQuery}
              />
              <CommandList>
                <CommandEmpty>未找到业务类型。</CommandEmpty>
                <CommandGroup>
                  {filteredBusinessTypes.map((bt) => (
                    <CommandItem
                      key={bt}
                      value={bt}
                      onSelect={handleSelect}
                    >
                      <Check
                        className={`mr-2 h-4 w-4 ${tempSelection.includes(bt) ? "opacity-100" : "opacity-0"}`}
                      />
                      {bt}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
              <div className="p-2 border-t flex justify-between">
                <div className='flex items-center gap-1'>
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={handleDeselectAll}>清空</Button>
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={handleSelectAll}>全选</Button>
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={handleInvertSelection}>反选</Button>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-8" onClick={handleCancel}>取消</Button>
                    <Button variant="default" size="sm" className="h-8" onClick={handleApply}>应用</Button>
                </div>
              </div>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
