
// Represents the output from the Python model
export interface AnalysisResult {
  diagnosis: string;
  prognosis: string;
  riskStratification: "Low" | "Intermediate" | "High";
  treatmentResponse: {
    treatment: string;
    predictedResponse: "Effective" | "Moderately Effective" | "Ineffective" | "Not Indicated";
    confidence: number;
    evidence?: string;
    drugSensitivity?: {
      drug: string;
      ic50: string;
    }[];
  }[];
  targetedGenes: string[];
}

export interface PatientRecord {
  patientId: string;
  age: number;
  gender: 'Female';
  analysisStatus: "Completed" | "In Progress" | "Pending";
  uploadDate: string;
  analysisResult?: AnalysisResult;
  files: { name: string; type: 'Clinical' | 'Mutations' | 'Expression' | 'CNA' | 'Methylation' | 'Gene Panel' | 'Omics'; size: string }[];
  extractedData?: {
      [category: string]: {
          [key: string]: string;
      }
  };
}

// This data is used to seed the database if it's empty.
export const patientRecords: PatientRecord[] = [
  { 
    patientId: "P00123", 
    age: 58,
    gender: 'Female',
    analysisStatus: "Completed", 
    uploadDate: "2024-06-15", 
    files: [
        { name: "P00123_mutations.vcf.gz", type: "Mutations", size: "85.2 MB" },
        { name: "P00123_clinical.csv", type: "Clinical", size: "12 KB" },
    ],
    extractedData: {
        "Clinical Data": {
            "Tumor Size": "2.5 cm",
            "Lymph Node Status": "Positive (2/15)",
            "Histologic Grade": "Grade 3",
            "ER Status": "Negative",
            "PR Status": "Negative",
            "HER2 Status": "Negative",
        },
        "Genomic Mutations": {
            "BRCA1": "Pathogenic",
            "TP53": "p.R273H"
        }
    },
    analysisResult: { diagnosis: "Invasive Ductal Carcinoma, Stage IIA", prognosis: "Favorable, 95% 5-year survival.", riskStratification: "Low", treatmentResponse: [{ treatment: "Chemotherapy", predictedResponse: "Effective", confidence: 0.85, evidence: "High Ki-67", drugSensitivity: [{ drug: "Doxorubicin", ic50: "0.5uM" }] }, { treatment: "Hormone Therapy", predictedResponse: "Ineffective", confidence: 0.92, evidence: "ER/PR negative" }], targetedGenes: ["BRCA1", "TP53"] } 
  },
  { 
    patientId: "P00124", 
    age: 67,
    gender: 'Female',
    analysisStatus: "In Progress", 
    uploadDate: "2024-06-18",
    files: [
        { name: "P00124_rnaseq.bam", type: "Expression", size: "1.2 GB" },
    ],
    extractedData: {
       "Clinical Data": {
           "Tumor Size": "3.1 cm",
           "Lymph Node Status": "Unknown",
       }
    },
  },
  { 
    patientId: "P00125", 
    age: 45,
    gender: 'Female',
    analysisStatus: "Pending", 
    uploadDate: "2024-06-20",
    files: [
        { name: "P00125_panel.tsv", type: "Gene Panel", size: "2.1 MB" },
        { name: "P00125_path_report.pdf", type: "Clinical", size: "450 KB" },
    ],
    extractedData: {
        "Clinical Data": {
            "Tumor Size": "1.8 cm",
            "Lymph Node Status": "Negative",
            "Histologic Grade": "Grade 2",
            "ER Status": "Positive",
            "PR Status": "Positive",
            "HER2 Status": "Negative",
        }
    },
  },
  { 
    patientId: "P00126", 
    age: 72,
    gender: 'Female',
    analysisStatus: "Pending", 
    uploadDate: "2024-07-01",
    files: [
        { name: "P00126_clinical_notes.pdf", type: "Clinical", size: "800 KB" },
    ],
    extractedData: {
       "Clinical Data": {
            "Tumor Size": "4.0 cm",
            "Lymph Node Status": "Positive (5/20)",
       }
    },
  },
  { 
    patientId: "P00127", 
    age: 51,
    gender: 'Female',
    analysisStatus: "Completed", 
    uploadDate: "2024-07-03", 
    files: [
        { name: "P00127_methylation.bed", type: "Methylation", size: "25.7 MB" },
        { name: "P00127_cna.seg", type: "CNA", size: "5.3 MB" },
        { name: "P00127_clinical_data.csv", type: "Clinical", size: "15 KB" },
    ],
    extractedData: {
        "Clinical Data": {
            "Tumor Size": "1.2 cm",
            "Lymph Node Status": "Negative",
            "Histologic Grade": "Grade 1",
            "ER Status": "Positive",
            "PR Status": "Positive",
            "HER2 Status": "Negative",
        },
        "Copy Number Alterations": {
            "CDH1 Loss": "Yes"
        }
    },
    analysisResult: { diagnosis: "Lobular Carcinoma, Stage I", prognosis: "Very Favorable, 98% 5-year survival.", riskStratification: "Low", treatmentResponse: [{ treatment: "Hormone Therapy", predictedResponse: "Effective", confidence: 0.95, evidence: "ER/PR positive" }], targetedGenes: ["CDH1"] } 
  },
];
