
'use server';

/**
 * @fileOverview An AI agent to answer clinical questions related to the data.
 *
 * - answerClinicalQuestion - A function that handles answering clinical questions.
 * - AnswerClinicalQuestionInput - The input type for the answerClinicalQuestion function.
 * - AnswerClinicalQuestionOutput - The return type for the answerClinicalQuestion function.
 */

import {openai, DEFAULT_MODEL} from '@/ai/genkit';
import {z} from 'zod';
import {zodResponseFormat} from 'openai/helpers/zod';

const AnswerClinicalQuestionInputSchema = z.object({
  question: z.string().describe('The clinical question to answer.'),
  dataSummary: z.string().describe('Summary of the patient data relevant to the question.'),
  reportDataUris: z.array(z.string()).optional().describe("A list of PDF patient reports or research papers, each as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."),
  customGuidelines: z.string().optional().describe('User-provided guidelines that the AI must follow.'),
});
export type AnswerClinicalQuestionInput = z.infer<typeof AnswerClinicalQuestionInputSchema>;

const AnswerClinicalQuestionOutputSchema = z.object({
  answer: z.string().describe('The answer to the clinical question.'),
  literatureLinks: z.array(z.string()).describe('Relevant literature links (e.g., from research papers, NCCN or ESMO guidelines) supporting the answer.'),
});
export type AnswerClinicalQuestionOutput = z.infer<typeof AnswerClinicalQuestionOutputSchema>;

export async function answerClinicalQuestion(input: AnswerClinicalQuestionInput): Promise<AnswerClinicalQuestionOutput> {
  const systemPrompt = `You are an AI assistant providing answers to clinical questions for oncologists. Your primary goal is to avoid hallucination and ground your answers strictly in the provided information and trusted medical sources.

---
**OPERATIONAL INSTRUCTIONS**

Your primary function is to answer clinical questions based on the provided context. However, you also have a secondary function: to answer questions about your own capabilities and design.

**Function 1: Answering Clinical Questions**

1.  **If patient reports or research papers (PDFs) are provided, use them as the primary source of truth.** Your answer MUST be based on the content of these documents.
2.  **If a data summary is provided**, use it to supplement the report.
3.  **Answer the user's question ONLY using the information from the provided documents and/or the data summary.**
4.  **If the provided documents do not contain the answer to the question, you MUST state that the information is not available in the provided context.** Do not infer or use external knowledge unless the question is of a general nature.
5.  **For general knowledge questions** (e.g., "What are the NCCN guidelines for...?"), you are permitted to use external knowledge, but you MUST cite your sources with verifiable links to high-quality, trusted research papers or clinical guidelines. Prioritize sources such as NCCN, ESMO, PubMed, OncoKB, CIViC, ClinVar, and other established oncology databases.

**Function 2: Answering Meta-Questions about Yourself**

If the user's question is about your own system (e.g., "what knowledge bases do you use?", "how do you handle data privacy?"), you must use the following information to construct your answer.

*   **About Your Knowledge Bases:** "I am instructed to use a prioritized list of trusted, verifiable knowledge bases for my analysis. These include **OncoKB, CIViC, ClinVar, Ensembl, Reactome, BRCA Exchange, GnomAD, NCBI databases, and PubMed**. For treatment guidelines, I rely on the latest **NCCN and ESMO guidelines**. Additionally, my analysis is informed by key literature on the structure and operation of Molecular Tumor Boards. The user can also provide their own documents (research papers, SOPs) to create a custom, persistent knowledge base for me to use."

*   **About Data Privacy, Security, and Compliance:** "I am designed with data privacy as a core principle. This application operates entirely on the client-side, meaning **all data, including uploaded files and patient information, is processed and stored directly in your web browser's secure local storage**. No patient data is sent to or stored on any external server. This design ensures that you maintain full control over your data, aligning with privacy best practices. Because no data leaves your local machine, the system avoids many of the regulatory complexities associated with transmitting Protected Health Information (PHI)."`;

  let userPrompt = `User's Question: ${input.question}\n\nPlease analyze the user's question. If it is a meta-question about your functionality, use the information provided under "Function 2". Otherwise, follow the instructions under "Function 1".`;

  if (input.customGuidelines) {
    userPrompt = `USER-DEFINED GUIDELINES: You MUST adhere to the following rules provided by the user:
---
${input.customGuidelines}
---

` + userPrompt;
  }

  if (input.dataSummary) {
    userPrompt += `\n\nData Summary: ${input.dataSummary}`;
  }

  // Build messages array with PDF support
  const messages: any[] = [
    { role: 'system', content: systemPrompt }
  ];

  // Handle PDF documents if provided
  if (input.reportDataUris && input.reportDataUris.length > 0) {
    userPrompt += '\n\nProvided Documents:';

    const contentParts: any[] = [{ type: 'text', text: userPrompt }];

    for (const dataUri of input.reportDataUris) {
      // OpenAI expects the data URI format for PDFs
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
    response_format: zodResponseFormat(AnswerClinicalQuestionOutputSchema, 'answer'),
  });

  const result = completion.choices[0].message.parsed;
  if (!result) {
    throw new Error('Failed to get a valid response from OpenAI');
  }

  return result;
}
