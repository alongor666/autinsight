import type { InsuranceData } from '@/types';

export const calculateKpis = (data: InsuranceData[]) => {
  if (data.length === 0) {
    return {
      totalPremium: 0,
      totalClaims: 0,
      totalPolicies: 0,
      avgSatisfaction: 0,
      claimRatio: 0,
      avgPremiumPerPolicy: 0,
    };
  }

  const totalPremium = data.reduce((sum, row) => sum + row['保费收入'], 0);
  const totalClaims = data.reduce((sum, row) => sum + row['赔付支出'], 0);
  const totalPolicies = data.reduce((sum, row) => sum + row['新单件数'], 0);
  const avgSatisfaction = data.reduce((sum, row) => sum + row['客户满意度'], 0) / data.length;
  const claimRatio = totalPremium > 0 ? (totalClaims / totalPremium) * 100 : 0;
  const avgPremiumPerPolicy = totalPolicies > 0 ? totalPremium / totalPolicies : 0;


  return {
    totalPremium,
    totalClaims,
    totalPolicies,
    avgSatisfaction,
    claimRatio,
    avgPremiumPerPolicy,
  };
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(amount);
};

export const formatPercentage = (value: number) => {
  return `${value.toFixed(1)}%`;
};

export const formatNumber = (value: number, precision = 0) => {
  return new Intl.NumberFormat('zh-CN', {maximumFractionDigits: precision}).format(value);
};
