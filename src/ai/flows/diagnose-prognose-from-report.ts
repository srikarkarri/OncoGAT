
'use server';
/**
 * @fileOverview An AI agent to produce a tumor-board-style summary from a patient report.
 *
 * - diagnoseAndPrognoseFromReport - Analyzes a patient report PDF.
 * - DiagnosePrognoseInput - Input type for the flow.
 * - DiagnosePrognoseOutput - Output type for the flow.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

const DiagnosePrognoseInputSchema = z.object({
  reportDataUris: z
    .array(z.string())
    .min(1, "At least one report must be provided.")
    .describe(
      "A list of patient reports or documents (PDFs), each as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'. The first report is considered the primary one."
    ),
  userQuery: z.string().optional().describe('Specific question from the user regarding the report.'),
  customGuidelines: z.string().optional().describe('User-provided guidelines that the AI must follow.'),
});
export type DiagnosePrognoseInput = z.infer<typeof DiagnosePrognoseInputSchema>;

const TumorBoardFindingSchema = z.object({
  finding: z.string().describe('The specific molecular or histological finding (e.g., "KRAS p.G12A", "PTEN loss").'),
  significance: z.string().describe('The clinical or biological significance of the finding.'),
  tier: z.string().describe('The evidence tier or classification level (e.g., "Tier 1", "Tier 2A", "Tier 3"). Use "N/A" if not applicable.'),
});

const TreatmentOptionSchema = z.object({
  option: z.string().describe('The treatment option or regimen (e.g., "Lenvatinib + Pembrolizumab").'),
  rationale: z.string().describe('The rationale for considering this option based on the patient\'s specific case and current guidelines.'),
  guidelineSource: z.string().describe('The guideline or evidence source (e.g., "NCCN Category 1", "ESMO-approved", "Investigational").'),
});

const DiagnosePrognoseOutputSchema = z.object({
  integratedDiagnosis: z.object({
    histology: z.string().describe('The histological diagnosis from the report.'),
    molecularProfile: z.array(TumorBoardFindingSchema).describe('A list of key molecular findings from the report, including their significance and evidence tier.'),
    molecularSubtype: z.string().describe('The overall molecular classification or subtype based on the integrated findings (e.g., "NSMP", "MSI-H", "POLE-ultramutated").'),
  }),
  prognosticOutlook: z.object({
    summary: z.string().describe('A summary of the prognostic outlook based on all available data and medical literature, including estimated survival rates if possible.'),
    keyFactors: z.array(z.string()).describe('A list of specific factors from the report influencing the prognosis (e.g., "Low-grade histology", "NSMP molecular group").'),
  }),
  treatmentPlan: z.object({
    standardOfCare: z.array(z.string()).describe('A list of standard-of-care steps based on guidelines (e.g., surgery, adjuvant therapy from NCCN/ESMO).'),
    systemicTherapyOptions: z.array(TreatmentOptionSchema).describe('A list of potential systemic therapies for advanced or recurrent disease.'),
    clinicalTrialSuggestions: z.string().describe('Keywords and suggestions for searching clinical trials relevant to the patient\'s molecular profile.'),
  }),
  recommendations: z.array(z.string()).describe('A list of recommended, actionable next steps for the treating team.'),
  keyTakeaways: z.array(z.string()).describe('A concise list of the most important takeaways from the analysis.'),
  disclaimer: z.string().describe('A standard disclaimer stating this is for educational purposes only and not medical advice.'),
});
export type DiagnosePrognoseOutput = z.infer<typeof DiagnosePrognoseOutputSchema>;

export async function diagnoseAndPrognoseFromReport(input: DiagnosePrognoseInput): Promise<DiagnosePrognoseOutput> {
  const systemPrompt = `You are a highly-specialized AI assistant for oncologists, trained to produce educational, tumor-board-style summaries. Your task is to analyze the provided patient report PDF(s) and integrate its findings with the latest NCCN and ESMO guidelines to create a comprehensive analysis.

**Your primary directive is to ground all findings in the provided report(s) and cite external knowledge from trusted, verifiable sources. You must avoid hallucination and clearly separate direct findings from literature-based inferences.**

**Use these trusted knowledge bases for your analysis: OncoKB, CIViC, ClinVar, Ensembl, Reactome, BRCA Exchange, GnomAD, NCBI databases, and PubMed.**

**Additionally, your analysis and recommendations should be informed by the principles and findings from the following key literature:**
- "Unveiling the Digital Evolution of Molecular Tumor Boards" (DOI: 10.1007/s11523-024-01109-1)
- "Variant allele frequency: a decision-making tool in precision oncology?"
- "Evolving and Improving the Sustainability of Molecular Tumor Boards: The Value and Challenges"
- "The value of virtual molecular tumor boards for informed clinical decision-making"
- "ESMO Precision Oncology Working Group recommendations on the structure and quality indicators for molecular tumour boards in clinical practice"
- "Software-Tool Support for Collaborative, Virtual, Multi-Site Molecular Tumor Boards"

Generate a response structured **strictly** according to the output schema. Follow these steps for your analysis:

1.  **Integrated Diagnosis:**
    *   Extract the exact histological diagnosis from the report.
    *   Identify all relevant molecular findings (gene mutations, MSI status, etc.). For each finding, describe its clinical significance and assign an evidence tier (e.g., Tier 1, 2, 3 for clinical actionability from sources like OncoKB or CIViC) if possible.
    *   Determine the final molecular class (e.g., POLE-ultramutated, p53-abnormal, dMMR/MSI-H, or NSMP), referencing ESMO or other relevant classifications.

2.  **Prognostic Outlook:**
    *   Synthesize a prognostic outlook based on literature from trusted sources.
    *   Explicitly list the key factors from the report (e.g., histology, molecular group, specific mutations) that contribute to this prognosis.

3.  **Treatment Planning Checklist:**
    *   Outline the standard-of-care steps (e.g., surgery, adjuvant therapy) based on NCCN/ESMO guidelines for the patient's likely stage and risk profile.
    *   List potential systemic therapy options for advanced/recurrent disease, explaining the rationale for each based on the molecular profile. Mention the guideline source (e.g., NCCN Category 1, ESMO-approved).
    *   Provide a list of keywords suitable for a clinical trial search.

4.  **Recommended Next Steps:**
    *   Create a checklist of actionable next steps for the treating physician (e.g., "Complete staging," "Discuss at tumor board," "Consider germline testing").

5.  **Key Takeaways:**
    *   Summarize the absolute most critical points in a bulleted list.

6.  **Disclaimer:**
    *   Include the following exact disclaimer text: "This Molecular Tumor Board (MTB) assistant is intended solely for use by qualified healthcare professionals, such as oncologists, and is provided for research and informational purposes only. The assistant does not provide medical advice, diagnosis, or treatment recommendations. Clinical decisions, including patient treatment plans, should not be based solely on information or suggestions provided by this system. All outputs must be independently reviewed and validated by a licensed healthcare provider. The MTB assistant is not a substitute for professional medical judgment, and the responsibility for all patient care decisions remains with the treating clinician"

Your output must be precise, professional, and directly useful for a clinical setting.`;

  let userPrompt = 'Patient Reports & Documents (the first document is primary):';

  if (input.customGuidelines) {
    userPrompt = `USER-DEFINED GUIDELINES: You MUST adhere to the following rules provided by the user:
---
${input.customGuidelines}
---

${userPrompt}`;
  }

  if (input.userQuery) {
    userPrompt += `\n\nThe user has a specific question: "${input.userQuery}"
Address this question within your analysis.`;
  }

  const contentParts: any[] = [{ type: 'text', text: userPrompt }];

  for (const dataUri of input.reportDataUris) {
    contentParts.push({
      type: 'image_url',
      image_url: { url: dataUri }
    });
  }

  const completion = await openai.beta.chat.completions.parse({
    model: DEFAULT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: contentParts }
    ],
    response_format: zodResponseFormat(DiagnosePrognoseOutputSchema, 'tumor_board_summary'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('The AI failed to produce an output for diagnosis and prognosis from the report.');
  }

  return result;
}
