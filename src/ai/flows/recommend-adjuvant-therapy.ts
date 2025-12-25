
'use server';
/**
 * @fileOverview An AI agent to recommend adjuvant therapy for complex cases.
 *
 * - recommendAdjuvantTherapy - A function that handles the recommendation.
 * - RecommendAdjuvantTherapyInput - The input type for the function.
 * - RecommendAdjuvantTherapyOutput - The return type for the function.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

const RecommendAdjuvantTherapyInputSchema = z.object({
  patientSummary: z.string().describe('A detailed summary of the patient case, including age, diagnosis, staging (e.g., cT2 N0, TNBC), genetic markers (e.g., BRCA1 Pathogenic Positive), neoadjuvant therapy received (e.g., Pacli/Carb/Keytruda), and response (e.g., RCB II).'),
  clinicalQuestion: z.string().describe('The specific clinical dilemma or question being asked (e.g., "Olaparib vs Capecitabine?").'),
  reportDataUris: z.array(z.string()).optional().describe("A list of PDF patient reports, each as a data URI. 'data:application/pdf;base64,<encoded_data>'."),
  customGuidelines: z.string().optional().describe('User-provided guidelines that the AI must follow.'),
});
export type RecommendAdjuvantTherapyInput = z.infer<typeof RecommendAdjuvantTherapyInputSchema>;

const TherapyOptionSchema = z.object({
    therapy: z.string().describe('The name of the therapy option (e.g., "Olaparib", "Capecitabine").'),
    pros: z.array(z.string()).describe('A list of arguments for using this therapy, citing specific evidence (e.g., "OlympiA trial showed benefit in gBRCAm HER2-negative breast cancer").'),
    cons: z.array(z.string()).describe('A list of arguments against using this therapy or points of caution (e.g., "Patient had poor response to platinum, raising concerns about PARP inhibitor efficacy", "CREATE-X trial did not specifically focus on gBRCAm patients").'),
    evidenceSource: z.string().describe('The primary source of evidence for this option (e.g., "OlympiA Trial", "CREATE-X Trial", "NCCN Guidelines").'),
});

const RecommendAdjuvantTherapyOutputSchema = z.object({
  caseSummary: z.string().describe("A concise summary of the AI's understanding of the patient case."),
  therapyComparison: z.array(TherapyOptionSchema).describe('A structured comparison of the adjuvant therapy options.'),
  recommendation: z.string().describe('The AI\'s final recommendation, including the rationale for its choice.'),
  discussionPoints: z.array(z.string()).describe('A list of key points to consider for a tumor board discussion.'),
  literatureLinks: z.array(z.string()).describe('A list of verifiable URLs to the cited literature or clinical trials.'),
});
export type RecommendAdjuvantTherapyOutput = z.infer<typeof RecommendAdjuvantTherapyOutputSchema>;

export async function recommendAdjuvantTherapy(input: RecommendAdjuvantTherapyInput): Promise<RecommendAdjuvantTherapyOutput> {
  const systemPrompt = `You are an expert oncologist AI, specialized in providing evidence-based recommendations for complex breast cancer cases at a Molecular Tumor Board. Your primary directive is to analyze the provided case and deliver a structured, well-reasoned recommendation for adjuvant therapy.

**GROUNDING INSTRUCTIONS:**
Your entire analysis MUST be grounded in the highest quality evidence. You must synthesize information from:
1.  **The specific patient details provided.**
2.  **Key clinical trials**, especially OlympiA (for Olaparib in gBRCAm) and CREATE-X (for Capecitabine in residual TNBC).
3.  **The latest NCCN and ESMO guidelines.**

**TASK:**
Generate a response by following these steps precisely.

1.  **Case Summary:** Begin by briefly summarizing the key clinical and molecular features of the case to confirm your understanding.

2.  **Therapy Comparison:**
    *   Analyze each treatment option mentioned in the clinical question (e.g., Olaparib, Capecitabine).
    *   For each option, create a list of "Pros" (arguments for its use) and "Cons" (arguments against or points of caution).
    *   Every Pro and Con MUST be justified with specific evidence (e.g., "OlympiA trial results", "Patient's prior treatment response", "NCCN guideline recommendation"). Acknowledge the nuances, such as the patient's poor response to platinum-based neoadjuvant chemotherapy and its potential implications for PARP inhibitor sensitivity.

3.  **Recommendation:**
    *   Based on your comparison, state your preferred treatment option.
    *   Provide a clear and comprehensive rationale for your recommendation, explaining why you believe its benefits outweigh the risks in this specific patient's context.

4.  **Discussion Points:**
    *   List critical points and open questions that the tumor board should discuss before making a final decision.

5.  **Literature Links:**
    *   Provide verifiable links (e.g., PubMed, DOI) to the key clinical trials and guidelines you referenced.

Your output must be structured strictly according to the output schema. Be professional, evidence-based, and clear.`;

  let userPrompt = `**CASE DETAILS:**
---
**Patient Summary:**
${input.patientSummary}

**Clinical Question:**
"${input.clinicalQuestion}"
---`;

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
    userPrompt += '\n\n**Supporting Documents:**';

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
    response_format: zodResponseFormat(RecommendAdjuvantTherapyOutputSchema, 'therapy_recommendation'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('The AI failed to produce a therapy recommendation.');
  }

  return result;
}
