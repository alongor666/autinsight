import type { InsuranceData } from '@/types';

export function parseCsv(csvText: string): InsuranceData[] {
  try {
    const lines = csvText.trim().split(/\r\n|\n/);
    if (lines.length < 2) {
      return [];
    }

    const header = lines[0].split(',').map(h => h.trim());
    const numericHeaders = ['保费收入', '赔付支出', '新单件数', '客户满意度'];
    
    const data = lines.slice(1).map(line => {
      if (!line.trim()) return null;
      const values = line.split(',');
      const entry: { [key: string]: string | number } = {};
      header.forEach((key, index) => {
        const value = values[index] ? values[index].trim() : '';
        if (numericHeaders.includes(key)) {
          entry[key] = parseFloat(value) || 0;
        } else {
          entry[key] = value;
        }
      });
      return entry as InsuranceData;
    }).filter(Boolean) as InsuranceData[];

    return data;
  } catch (error) {
    console.error("Failed to parse CSV:", error);
    return [];
  }
}

export function convertToCsv(data: InsuranceData[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(',')];

  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header as keyof InsuranceData];
      return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
    });
    csvRows.push(values.join(','));
  });

  return csvRows.join('\n');
}
