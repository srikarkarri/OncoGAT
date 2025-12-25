// This file is being renamed to src/app/(app)/molecular-tumor-board-assistant/actions.ts
"use server";

import {
  answerClinicalQuestion,
  AnswerClinicalQuestionInput,
  AnswerClinicalQuestionOutput
} from "@/ai/flows/answer-clinical-question";
import {
  explainPrediction,
  ExplainPredictionInput,
  ExplainPredictionOutput
} from "@/ai/flows/explain-prediction";
import {
  summarizeLiterature,
  SummarizeLiteratureInput,
  SummarizeLiteratureOutput
} from "@/ai/flows/summarize-literature";
import {
  diagnoseAndPrognoseFromReport,
  DiagnosePrognoseInput,
  DiagnosePrognoseOutput
} from "@/ai/flows/diagnose-prognose-from-report";

import type { AnalysisResult } from "@/lib/mock-data";

export type AiTool = "clinical_question" | "explain_prediction" | "summarize_literature" | "diagnose_prognose_report";

export interface AiRequest {
  tool: AiTool;
  message: string; // The user's primary text input/question.
  reportDataUri?: string; // Optional PDF report as data URI
  
  // For 'clinical_question'
  dataSummary?: string; 
  
  // For 'explain_prediction'
  patientId?: string;
  analysisResults?: AnalysisResult;

  // For 'summarize_literature'
  modelPredictions?: string; 
  clinicalQuestions?: string;
}

export interface AiResponse {
  answer?: string;
  explanation?: string;
  literatureSummary?: string;
  literatureLinks?: string[];
  supportingEvidence?: string[];
  tumorBoardSummary?: DiagnosePrognoseOutput;
  error?: string;
}

export async function processAiRequest(request: AiRequest): Promise<AiResponse> {
  if (!process.env.OPENAI_API_KEY) {
    // Return mock data if API key is not available
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate AI thinking time

    switch (request.tool) {
      case "clinical_question":
        return {
          answer: `This is a mock AI answer to your clinical question: "${request.message}". To get a real response, please configure an OpenAI API Key.`,
          literatureLinks: ["https://www.nccn.org/guidelines", "https://pubmed.ncbi.nlm.nih.gov/"]
        };
      case "explain_prediction":
        return { 
          explanation: `This is a mock explanation for patient ${request.patientId} regarding "${request.message}". The AI would normally break down the analysis results here, citing both the patient's specific data points and external literature to support its rationale.`,
          supportingEvidence: ["Mock Factor: High Ki-67 value from patient analysis", "Mock Factor: ER/PR negative status"],
          literatureLinks: ["https://www.cancer.gov/types/breast/patient/breast-treatment-pdq", "https://ascopubs.org/journal/jco"]
        };
      case "summarize_literature":
        return { 
            literatureSummary: `This is a mock literature summary based on the provided predictions. The AI would normally search for and summarize relevant papers from trusted sources like PubMed and ASCO.`,
            literatureLinks: ["https://ascopubs.org/journal/jco", "https://www.nejm.org/oncology"]
        };
      case "diagnose_prognose_report":
        return { 
          tumorBoardSummary: {
            integratedDiagnosis: {
              histology: "Low-grade endometrioid adenocarcinoma of the endometrium (grade 1-2)",
              molecularProfile: [
                { finding: "KRAS p.G12A (VAF 20 %)", significance: "Oncogenic activator of MAP-K pathway", tier: "2D" },
                { finding: "PTEN p.R233* truncating (VAF 21 %)", significance: "Tumour-suppressor loss → PI3K/AKT activation", tier: "2D" },
                { finding: "MSI: Stable", significance: "Rules out dMMR/MSI-H subtype", tier: "N/A" }
              ],
              molecularSubtype: "NSMP (No Specific Molecular Profile)"
            },
            prognosticOutlook: {
              summary: "If surgically staged as IA–IB, the expected 5-year disease-specific survival is roughly 88–92 %.",
              keyFactors: ["Low-grade endometrioid histology", "NSMP molecular group", "MSI-stable"]
            },
            treatmentPlan: {
              standardOfCare: ["Surgical staging – Total hysterectomy + BSO ± sentinel LND.", "Pathology-driven risk stratification.", "Adjuvant therapy based on stage/risk (e.g., observation, brachytherapy)."],
              systemicTherapyOptions: [
                { option: "Lenvatinib + Pembrolizumab", rationale: "For MSI-stable disease after progression on platinum.", guidelineSource: "NCCN Category 1" },
                { option: "MEK inhibitors (Trametinib)", rationale: "Pre-clinical sensitivity for KRAS-G12A; clinical trial option.", guidelineSource: "Investigational" }
              ],
              clinicalTrialSuggestions: "endometrial AND KRAS OR PTEN, NSMP, AKT inhibitor, MEK inhibitor"
            },
            recommendations: ["Complete staging – confirm FIGO stage, LVSI, ER/PR, and p53 IHC.", "Discuss at multidisciplinary tumour board for adjuvant decision.", "Offer trial screening if recurrence risk is high or disease is advanced."],
            keyTakeaways: ["Molecular subtype is NSMP (intermediate risk).", "Standard surgery ± radiation remains cornerstone.", "KRAS-G12A and PTEN-LOF open doors to investigational inhibitors."],
            disclaimer: "This is a mock response for educational purposes only. Not for clinical use. Confirm all plans with a board-certified gynecologic oncologist."
          }
        };
      default:
        return { error: "Invalid tool selected in mock mode." };
    }
  }
  
  try {
    switch (request.tool) {
      case "clinical_question":
        if (!request.dataSummary && !request.message) {
          return { error: "A question or data summary is required." };
        }
        const cqInput: AnswerClinicalQuestionInput = {
          question: request.message,
          dataSummary: request.dataSummary || "",
          reportDataUri: request.reportDataUri,
        };
        const cqOutput: AnswerClinicalQuestionOutput = await answerClinicalQuestion(cqInput);
        return { answer: cqOutput.answer, literatureLinks: cqOutput.literatureLinks };

      case "explain_prediction":
        if (!request.patientId || !request.analysisResults) {
          return { error: "Patient ID and full analysis results are required for explaining predictions." };
        }
        const epInput: ExplainPredictionInput = {
          patientId: request.patientId,
          userQuery: request.message,
          analysisResults: {
            diagnosis: request.analysisResults.diagnosis,
            prognosis: request.analysisResults.prognosis,
            riskStratification: request.analysisResults.riskStratification,
            treatmentResponses: request.analysisResults.treatmentResponse.map(tr => ({
                treatment: tr.treatment,
                predictedResponse: tr.predictedResponse,
                confidence: tr.confidence,
                evidence: tr.evidence,
                drugSensitivity: tr.drugSensitivity
            })),
            targetedGenes: request.analysisResults.targetedGenes,
          },
          reportDataUri: request.reportDataUri,
        };
        const epOutput: ExplainPredictionOutput = await explainPrediction(epInput);
        return {
          explanation: epOutput.explanation,
          supportingEvidence: epOutput.supportingEvidence,
          literatureLinks: epOutput.literatureLinks,
        };

      case "summarize_literature":
        if (!request.modelPredictions) {
          return { error: "Model predictions are required for summarizing literature." };
        }
        const slInput: SummarizeLiteratureInput = {
          modelPredictions: request.modelPredictions,
          clinicalQuestions: request.clinicalQuestions,
          reportDataUri: request.reportDataUri,
        };
        const { literatureSummary, literatureLinks } = await summarizeLiterature(slInput);
        return { literatureSummary, literatureLinks };

      case "diagnose_prognose_report":
        if (!request.reportDataUri) {
          return { error: "A patient report (PDF) is required for diagnosis and prognosis." };
        }
        const dpInput: DiagnosePrognoseInput = {
          reportDataUri: request.reportDataUri,
          userQuery: request.message,
        };
        const dpOutput: DiagnosePrognoseOutput = await diagnoseAndPrognoseFromReport(dpInput);
        return { tumorBoardSummary: dpOutput };

      default:
        const _exhaustiveCheck: never = request.tool;
        return { error: `Invalid AI tool selected: ${_exhaustiveCheck}` };
    }
  } catch (error) {
    console.error("AI processing error:", error);
    return { error: error instanceof Error ? error.message : "An unexpected error occurred." };
  }
}
