'use server';
/**
 * @fileOverview Generates explanations for a medical analysis report.
 *
 * - generateReportExplanation - A function that generates explanations for the report.
 * - GenerateReportExplanationInput - The input type for the function.
 * - GenerateReportExplanationOutput - The return type for the function.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

// Using the same structure as AnalysisResult but defining it locally for clarity
const AnalysisResultSchema = z.object({
    diagnosis: z.string(),
    prognosis: z.string(),
    riskStratification: z.enum(["Low", "Intermediate", "High"]),
    treatmentResponse: z.array(z.object({
        treatment: z.string(),
        predictedResponse: z.enum(["Effective", "Moderately Effective", "Ineffective", "Not Indicated"]),
        confidence: z.number(),
        evidence: z.string().optional(),
        drugSensitivity: z.array(z.object({
            drug: z.string(),
            ic50: z.string()
        })).optional()
    })),
    targetedGenes: z.array(z.string()),
});
export type GenerateReportExplanationInput = z.infer<typeof AnalysisResultSchema>;


const ExplanationSchema = z.object({
  diagnosis: z.string().describe("A detailed explanation for the diagnosis, linking it to potential underlying factors from the data."),
  prognosis: z.string().describe("An explanation for the prognosis, detailing the factors that influence it."),
  riskStratification: z.string().describe("A rationale for the given risk stratification level, referencing key biomarkers or data points."),
  treatmentResponses: z.array(z.object({
    treatment: z.string(),
    explanation: z.string().describe("A detailed rationale for the predicted response to this specific treatment, citing the provided evidence and what it means.")
  })).describe("An array of explanations for each treatment recommendation.")
});
export type GenerateReportExplanationOutput = z.infer<typeof ExplanationSchema>;

export async function generateReportExplanation(input: GenerateReportExplanationInput): Promise<GenerateReportExplanationOutput> {
  const systemPrompt = `You are a medical expert AI. Your task is to generate explanations for a patient's analysis report based **exclusively** on the provided JSON data. Do not hallucinate, infer, or add any information not present in the input JSON.

For each section of the report, you will generate an explanation based **only** on the data in the JSON above:
-   **diagnosis:** Explain the diagnosis. Your explanation must be based on the provided diagnosis string.
-   **prognosis:** Explain the prognosis, citing the specific factors from the analysis results that contribute to it.
-   **riskStratification:** Explain why the patient is in the specified risk category, referencing the exact data points from the analysis (e.g., "The 'High' risk is based on...").
-   **treatmentResponses:** For each treatment, provide a rationale for the predicted response by referencing the corresponding 'evidence' field from the input. Explain *why* that evidence (e.g., 'ER/PR negative', 'BRCA2 mutation') leads to the prediction.

If the provided JSON lacks sufficient detail to create a thorough explanation for a particular section, keep the explanation concise and strictly tied to the available data. Your primary directive is to be accurate and avoid making assumptions. Generate the output strictly in the requested JSON format.`;

  const userPrompt = `GROUNDING DATA - ANALYSIS RESULTS:
\`\`\`json
${JSON.stringify(input, null, 2)}
\`\`\``;

  const completion = await openai.beta.chat.completions.parse({
    model: DEFAULT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    response_format: zodResponseFormat(ExplanationSchema, 'report_explanation'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('The AI failed to generate report explanations.');
  }

  return result;
}
