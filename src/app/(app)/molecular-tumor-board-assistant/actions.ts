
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
import {
  recommendAdjuvantTherapy,
  RecommendAdjuvantTherapyInput,
  RecommendAdjuvantTherapyOutput
} from "@/ai/flows/recommend-adjuvant-therapy";


import type { AnalysisResult } from "@/lib/mock-data";

export type AiTool = "clinical_question" | "explain_prediction" | "summarize_literature" | "diagnose_prognose_report" | "recommend_adjuvant_therapy";

export interface AiRequest {
  tool: AiTool;
  message: string; // The user's primary text input/question.
  reportDataUris?: string[]; // Optional PDF reports as data URIs for the current session
  persistentDataUris?: string[]; // Optional persistent PDF reports from knowledge base
  customGuidelines?: string; // User-defined guidelines from the new page
  
  // For 'clinical_question'
  dataSummary?: string; 
  
  // For 'explain_prediction'
  patientId?: string;
  analysisResults?: AnalysisResult;

  // For 'summarize_literature'
  modelPredictions?: string; 
  clinicalQuestions?: string;
  
  // For 'recommend_adjuvant_therapy'
  patientSummary?: string;
}

export interface AiResponse {
  answer?: string;
  explanation?: string;
  literatureSummary?: string;
  literatureLinks?: string[];
  supportingEvidence?: string[];
  tumorBoardSummary?: DiagnosePrognoseOutput;
  therapyRecommendation?: RecommendAdjuvantTherapyOutput;
  error?: string;
}

export async function processAiRequest(request: AiRequest): Promise<AiResponse> {
  const allReportUris = [...(request.persistentDataUris || []), ...(request.reportDataUris || [])];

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
            disclaimer: "This Molecular Tumor Board (MTB) assistant is intended solely for use by qualified healthcare professionals, such as oncologists, and is provided for research and informational purposes only. The assistant does not provide medical advice, diagnosis, or treatment recommendations. Clinical decisions, including patient treatment plans, should not be based solely on information or suggestions provided by this system. All outputs must be independently reviewed and validated by a licensed healthcare provider. The MTB assistant is not a substitute for professional medical judgment, and the responsibility for all patient care decisions remains with the treating clinician"
          }
        };
      case "recommend_adjuvant_therapy":
        return {
          therapyRecommendation: {
            caseSummary: "Mock case summary: Based on the provided information, this appears to be a complex oncology case requiring adjuvant therapy consideration. To get real AI-powered recommendations, please configure an OpenAI API Key.",
            therapyComparison: [
              {
                therapy: "Option A (Example)",
                pros: [
                  "Supported by clinical trial evidence (mock data)",
                  "Well-tolerated in similar patient populations",
                  "Available through standard treatment protocols"
                ],
                cons: [
                  "May have interactions with concurrent medications",
                  "Requires close monitoring during treatment",
                  "Limited data in this specific molecular subtype"
                ],
                evidenceSource: "Mock Clinical Guidelines"
              },
              {
                therapy: "Option B (Example)",
                pros: [
                  "Targeted approach based on molecular profile",
                  "Recent approval for similar indications",
                  "Strong preclinical rationale"
                ],
                cons: [
                  "Higher cost considerations",
                  "Longer treatment duration required",
                  "Emerging safety profile still being established"
                ],
                evidenceSource: "Mock Trial Data"
              }
            ],
            recommendation: "This is mock recommendation data. For a comprehensive, evidence-based recommendation tailored to your specific case, please configure an OpenAI API Key. The AI will analyze the patient's molecular profile, treatment history, and current guidelines (NCCN, ESMO) to provide detailed therapy recommendations.",
            discussionPoints: [
              "Patient's prior treatment response and tolerability",
              "Molecular biomarkers and their clinical significance",
              "Quality of life considerations and patient preferences",
              "Access to clinical trials in the relevant indication",
              "Multidisciplinary team input (surgery, radiation, medical oncology)"
            ],
            literatureLinks: [
              "https://www.nccn.org/guidelines",
              "https://www.esmo.org/guidelines",
              "https://pubmed.ncbi.nlm.nih.gov/"
            ]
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
          reportDataUris: allReportUris,
          customGuidelines: request.customGuidelines,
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
          reportDataUris: allReportUris,
          customGuidelines: request.customGuidelines,
        };
        const epOutput: ExplainPredictionOutput = await explainPrediction(epInput);
        return {
          explanation: epOutput.explanation,
          supportingEvidence: epOutput.supportingEvidence,
          literatureLinks: epOutput.literatureLinks,
        };

      case "summarize_literature":
        const modelPredictionsContent = request.modelPredictions || request.message;
        if (!modelPredictionsContent) {
          return { error: "A question or model predictions are required for summarizing literature." };
        }
        const slInput: SummarizeLiteratureInput = {
          modelPredictions: modelPredictionsContent,
          clinicalQuestions: request.clinicalQuestions || '',
          reportDataUris: allReportUris,
          customGuidelines: request.customGuidelines,
        };
        const { literatureSummary, literatureLinks } = await summarizeLiterature(slInput);
        return { literatureSummary, literatureLinks };

      case "diagnose_prognose_report":
        if (allReportUris.length === 0) {
          return { error: "At least one patient report or knowledge base document is required for diagnosis and prognosis." };
        }
        const dpInput: DiagnosePrognoseInput = {
          reportDataUris: allReportUris,
          userQuery: request.message,
          customGuidelines: request.customGuidelines,
        };
        const dpOutput: DiagnosePrognoseOutput = await diagnoseAndPrognoseFromReport(dpInput);
        return { tumorBoardSummary: dpOutput };

      case "recommend_adjuvant_therapy":
        if (!request.patientSummary && !request.message) {
          return { error: "A patient summary and a clinical question are required." };
        }
        const ratInput: RecommendAdjuvantTherapyInput = {
            patientSummary: request.patientSummary || '',
            clinicalQuestion: request.message,
            reportDataUris: allReportUris,
            customGuidelines: request.customGuidelines,
        };
        const ratOutput = await recommendAdjuvantTherapy(ratInput);
        return { therapyRecommendation: ratOutput };

      default:
        const _exhaustiveCheck: never = request.tool;
        return { error: `Invalid AI tool selected: ${_exhaustiveCheck}` };
    }
  } catch (error) {
    console.error("AI processing error:", error);
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";

    if (errorMessage.includes("503") || errorMessage.toLowerCase().includes("overloaded")) {
        return { error: "The AI model is currently experiencing high demand. Please try again in a few moments." };
    }
    
    return { error: errorMessage };
  }
}

    
