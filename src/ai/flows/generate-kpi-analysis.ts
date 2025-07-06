// src/ai/flows/generate-kpi-analysis.ts
'use server';

/**
 * @fileOverview Generates a markdown analysis of selected KPIs and data ranges.
 *
 * - generateKpiAnalysis - A function that generates the KPI analysis.
 * - GenerateKpiAnalysisInput - The input type for the generateKpiAnalysis function.
 * - GenerateKpiAnalysisOutput - The return type for the generateKpiAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateKpiAnalysisInputSchema = z.object({
  kpis: z.array(z.string()).describe('List of Key Performance Indicators to analyze.'),
  dataRange: z.string().describe('The data range for the analysis (e.g., last week, last month).'),
  businessType: z.string().describe('The type of business to analyze (e.g., auto insurance, life insurance).'),
  data: z.string().describe('The CSV data to analyze'),
});

export type GenerateKpiAnalysisInput = z.infer<typeof GenerateKpiAnalysisInputSchema>;

const GenerateKpiAnalysisOutputSchema = z.object({
  analysis: z.string().describe('A markdown analysis of the selected KPIs and data range.'),
});

export type GenerateKpiAnalysisOutput = z.infer<typeof GenerateKpiAnalysisOutputSchema>;

export async function generateKpiAnalysis(input: GenerateKpiAnalysisInput): Promise<GenerateKpiAnalysisOutput> {
  return generateKpiAnalysisFlow(input);
}

const generateKpiAnalysisPrompt = ai.definePrompt({
  name: 'generateKpiAnalysisPrompt',
  input: {schema: GenerateKpiAnalysisInputSchema},
  output: {schema: GenerateKpiAnalysisOutputSchema},
  prompt: `You are an expert data analyst specializing in insurance data.

  Analyze the following Key Performance Indicators (KPIs) for the given data range and business type. Provide a markdown analysis of the key trends and insights.

  KPIs: {{kpis}}
  Data Range: {{dataRange}}
  Business Type: {{businessType}}
  Data: {{data}}

  Format the output as a markdown document.
  `,
});

const generateKpiAnalysisFlow = ai.defineFlow(
  {
    name: 'generateKpiAnalysisFlow',
    inputSchema: GenerateKpiAnalysisInputSchema,
    outputSchema: GenerateKpiAnalysisOutputSchema,
  },
  async input => {
    const {output} = await generateKpiAnalysisPrompt(input);
    return output!;
  }
);
