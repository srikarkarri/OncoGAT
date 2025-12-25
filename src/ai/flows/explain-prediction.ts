
'use server';

/**
 * @fileOverview Explains a specific prediction made for a patient using detailed analysis results.
 *
 * - explainPrediction - A function that explains the prediction for a patient.
 * - ExplainPredictionInput - The input type for the explainPrediction function.
 * - ExplainPredictionOutput - The return type for the explainPrediction function.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

const ExplainPredictionInputSchema = z.object({
  patientId: z.string().describe('The ID of the patient.'),
  userQuery: z.string().describe('The user\'s specific question about the prediction (e.g., "Why is this high risk?", "Tell me more about the drug sensitivity to Doxorubicin").'),
  analysisResults: z.object({
      diagnosis: z.string().describe('The final diagnosis for the patient.'),
      prognosis: z.string().describe('The predicted prognosis for the patient.'),
      riskStratification: z.string().describe('The patient\'s risk category (e.g., Low, Intermediate, High).'),
      treatmentResponses: z.array(z.object({
          treatment: z.string().describe('The name of the treatment.'),
          predictedResponse: z.string().describe('Predicted effectiveness (e.g., Effective, Ineffective).'),
          confidence: z.number().describe('Confidence score for the prediction.'),
          evidence: z.string().optional().describe('Supporting factors for the prediction.'),
          drugSensitivity: z.array(z.object({
              drug: z.string().describe('The specific drug.'),
              ic50: z.string().describe('The IC50 value, indicating sensitivity.')
          })).optional().describe('Sensitivity data for specific drugs within this treatment.')
      })).describe('An array of predicted responses to various treatments.'),
      targetedGenes: z.array(z.string()).describe('A list of relevant targeted genes or mutations.'),
  }).describe("The complete, structured analysis results from the prediction model."),
  reportDataUris: z.array(z.string()).optional().describe("A list of PDF patient reports or research papers, each as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."),
  customGuidelines: z.string().optional().describe('User-provided guidelines that the AI must follow.'),
});
export type ExplainPredictionInput = z.infer<typeof ExplainPredictionInputSchema>;

const ExplainPredictionOutputSchema = z.object({
  explanation: z.string().describe('The detailed explanation addressing the user\'s query, integrating patient data with external knowledge.'),
  supportingEvidence: z.array(z.string()).optional().describe('A list of key data points or factors from the analysis that support the explanation.'),
  literatureLinks: z.array(z.string()).optional().describe('Links to relevant, trusted scientific literature or clinical guidelines that support the explanation.'),
});
export type ExplainPredictionOutput = z.infer<typeof ExplainPredictionOutputSchema>;

export async function explainPrediction(input: ExplainPredictionInput): Promise<ExplainPredictionOutput> {
  const systemPrompt = `You are an expert AI assistant specialized in explaining complex cancer analysis results to clinicians. Your primary directive is to provide clear, accurate, and well-supported explanations by integrating two sources of information: the patient's specific data and authoritative external knowledge from trusted medical sources.

USER'S QUESTION FOR PATIENT ${input.patientId}:
"${input.userQuery}"

Your task is to answer the user's question by following these steps:
1.  **Analyze the Patient Data:** Thoroughly review the 'analysisResults' JSON to understand the patient's specific case.
2.  **Formulate the Core Explanation:** Base the core of your answer directly on the data points within the 'analysisResults' JSON.
3.  **Enrich with External Knowledge:** Contextualize the patient's data by drawing on established clinical guidelines and databases. Your external knowledge must be up-to-date and relevant. Use these trusted sources: NCCN, ESMO, PubMed, OncoKB, CIViC, ClinVar, Ensembl, Reactome.
4.  **Cite Everything:**
    *   For every claim based on the patient's data, you MUST cite the specific field from the JSON (e.g., "The patient's 'High' risk stratification...").
    *   For every piece of information from external sources, you MUST provide a verifiable link in the \`literatureLinks\` output field.
5.  **Be Explicit About Missing Information:** If the provided data is insufficient to answer the user's question, you MUST clearly state that the information is not available in the analysis results. Do not infer or hallucinate.
6.  **Structure the Output:** Populate the \`explanation\`, \`supportingEvidence\` (with key data points from the JSON), and \`literatureLinks\` fields in the output schema.

Your response must be a professional, clear synthesis of patient-specific data and general medical knowledge, with all sources clearly attributed.`;

  let userPrompt = `PRIMARY GROUNDING DATA - PATIENT ANALYSIS RESULTS:
\`\`\`json
${JSON.stringify(input.analysisResults, null, 2)}
\`\`\``;

  if (input.customGuidelines) {
    userPrompt = `USER-DEFINED GUIDELINES: You MUST adhere to the following rules provided by the user:
---
${input.customGuidelines}
---

${userPrompt}`;
  }

  const messages: any[] = [
    { role: 'system', content: systemPrompt }
  ];

  // Handle PDF documents if provided
  if (input.reportDataUris && input.reportDataUris.length > 0) {
    userPrompt += '\n\nSupporting documents (reports, papers) have also been uploaded. You may use them as a secondary source to supplement your explanation, but the JSON data is the primary source of truth.';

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
    response_format: zodResponseFormat(ExplainPredictionOutputSchema, 'explanation'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('Failed to get a valid response from OpenAI');
  }

  return result;
}
