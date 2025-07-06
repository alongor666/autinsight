"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter } from 'lucide-react';

interface FiltersProps {
  filters: { period: string; businessType: string };
  setFilters: React.Dispatch<React.SetStateAction<{ period: string; businessType: string }>>;
  periods: string[];
  businessTypes: string[];
}

export default function Filters({ filters, setFilters, periods, businessTypes }: FiltersProps) {
  return (
    <div className="sticky top-16 z-20 bg-background/90 backdrop-blur-sm py-4 -mx-8 px-8 border-b">
        <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center text-sm font-semibold text-foreground">
                <Filter className="w-4 h-4 mr-2" />
                全局筛选
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full sm:w-auto">
                <Select
                    value={filters.period}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, period: value }))}
                >
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="选择期间" />
                    </SelectTrigger>
                    <SelectContent>
                        {periods.map(p => (
                            <SelectItem key={p} value={p}>{p === 'all' ? '所有期间' : p}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select
                    value={filters.businessType}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, businessType: value }))}
                >
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="选择业务类型" />
                    </SelectTrigger>
                    <SelectContent>
                        {businessTypes.map(bt => (
                            <SelectItem key={bt} value={bt}>{bt === 'all' ? '所有业务类型' : bt}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    </div>
  );
}
