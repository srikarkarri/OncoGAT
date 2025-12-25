
"use server";

import {
  generateReportExplanation,
  GenerateReportExplanationInput,
  GenerateReportExplanationOutput
} from "@/ai/flows/generate-report-explanation";

export async function getExplanationsForReport(
  analysisResult: GenerateReportExplanationInput
): Promise<GenerateReportExplanationOutput | { error: string }> {
  if (!process.env.OPENAI_API_KEY) {
    // Return mock data if API key is not available
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate AI thinking time
    return {
      diagnosis: "This is a mock AI explanation for the diagnosis, provided because no API key was found. It highlights factors from the patient's data.",
      prognosis: "This mock prognosis explanation is based on simulated analysis of risk factors. The AI would normally provide a detailed rationale here.",
      riskStratification: `The risk stratification is explained here in this mock response. The AI would typically connect this to specific biomarkers.`,
      treatmentResponses: analysisResult.treatmentResponse.map(res => ({
        treatment: res.treatment,
        explanation: `This is a mocked AI rationale for the predicted response to ${res.treatment}. A real response would analyze the evidence: '${res.evidence}'.`
      })),
    };
  }

  try {
    const explanations = await generateReportExplanation(analysisResult);
    return explanations;
  } catch (error) {
    console.error("Error generating report explanations:", error);
    const message = error instanceof Error ? error.message : "An unknown error occurred while generating explanations.";
    return { error: message };
  }
}
