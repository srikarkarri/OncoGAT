
'use server';
/**
 * @fileOverview An AI agent that summarizes literature links based on model predictions.
 *
 * - summarizeLiterature - A function that handles the literature summarization process.
 * - SummarizeLiteratureInput - The input type for the summarizeLiterature function.
 * - SummarizeLiteratureOutput - The return type for the summarizeLiterature function.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

const SummarizeLiteratureInputSchema = z.object({
  modelPredictions: z
    .string()
    .describe('The model predictions to provide literature links and summaries for.'),
  clinicalQuestions: z
    .string()
    .optional()
    .describe('Any clinical questions to consider when summarizing literature.'),
  reportDataUris: z.array(z.string()).optional().describe("A list of PDF patient reports or research papers, each as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."),
  customGuidelines: z.string().optional().describe('User-provided guidelines that the AI must follow.'),
});
export type SummarizeLiteratureInput = z.infer<typeof SummarizeLiteratureInputSchema>;

const SummarizeLiteratureOutputSchema = z.object({
  literatureSummary: z.string().describe('A summary of relevant literature links and information, citing each source.'),
  literatureLinks: z.array(z.string()).describe('A list of verifiable URLs to the cited literature.'),
});
export type SummarizeLiteratureOutput = z.infer<typeof SummarizeLiteratureOutputSchema>;

export async function summarizeLiterature(input: SummarizeLiteratureInput): Promise<SummarizeLiteratureOutput> {
  const systemPrompt = `You are an AI research assistant for medical professionals. Your task is to find and summarize relevant scientific literature based on the provided information. Your response must be grounded in real, accessible, and high-quality scientific sources.

Based on this context, your task is to:
1.  **Find relevant literature**, prioritizing recent peer-reviewed research papers, clinical trials, and established guidelines from trusted organizations.
2.  **Use these trusted sources**: NCCN, ASCO, ESMO, OncoKB, CIViC, ClinVar, PubMed, and other databases from the image provided by the user.
3.  **Provide a concise summary** of the findings from the literature. Your summary must clearly connect the literature to the provided context.
4.  **Crucially, you MUST include verifiable links** (e.g., PubMed, DOI, or direct links to the articles/guidelines) for every single piece of literature you reference. Populate these in the \`literatureLinks\` field.
5.  **Do not invent studies or summaries.** If you cannot find relevant, high-quality literature, you must state that clearly.`;

  let userPrompt = `CONTEXT:
Model Predictions: ${input.modelPredictions}`;

  if (input.customGuidelines) {
    userPrompt = `USER-DEFINED GUIDELINES: You MUST adhere to the following rules provided by the user:
---
${input.customGuidelines}
---

${userPrompt}`;
  }

  if (input.clinicalQuestions) {
    userPrompt += `\nSpecific Clinical Questions: ${input.clinicalQuestions}`;
  }

  const messages: any[] = [
    { role: 'system', content: systemPrompt }
  ];

  // Handle PDF documents if provided
  if (input.reportDataUris && input.reportDataUris.length > 0) {
    userPrompt += '\n\nUploaded documents are also available for context:';

    const contentParts: any[] = [{ type: 'text', text: userPrompt }];

    for (const dataUri of input.reportDataUris) {
      contentParts.push({
        type: 'image_url',
        image_url: { url: dataUri }
      });
    }

    messages.push({ role: 'user', content: contentParts });
  } else {
    messages.push({ role: 'user', content: userPrompt });
  }

  const completion = await openai.beta.chat.completions.parse({
    model: DEFAULT_MODEL,
    messages,
    response_format: zodResponseFormat(SummarizeLiteratureOutputSchema, 'literature_summary'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('Failed to get a valid response from OpenAI');
  }

  return result;
}

