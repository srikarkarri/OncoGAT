
"use client";

import React, { useState, useEffect } from 'react';
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, FileSignature, AlertCircle, TestTube2, BrainCircuit, Printer } from 'lucide-react';
import { patientRecords, type AnalysisResult, type PatientRecord } from "@/lib/mock-data";
import { useToast } from "@/hooks/use-toast";
import { getExplanationsForReport } from './actions';
import { type GenerateReportExplanationOutput } from '@/ai/flows/generate-report-explanation';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// Helper component for loading state of explanations
const ExplanationPlaceholder = () => (
    <div className="text-sm mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md flex items-center gap-2 print:hidden">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span className="text-primary/80">Generating explanation...</span>
    </div>
);

// ReportDisplay Component
const ReportDisplay = ({
  patientId,
  analysis,
  explanations,
  isGeneratingExplanations,
  generatedDate,
}: {
  patientId: string;
  analysis: AnalysisResult;
  explanations: GenerateReportExplanationOutput | null;
  isGeneratingExplanations: boolean;
  generatedDate: Date | null;
}) => {
    const getRiskBadgeVariant = (risk: 'Low' | 'Intermediate' | 'High') => {
        if (risk === "Low") return "default";
        if (risk === "Intermediate") return "secondary";
        return "destructive";
    }

    const getResponseBadgeVariant = (response: AnalysisResult["treatmentResponse"][0]["predictedResponse"]) => {
        if (response === "Effective") return "default";
        if (response === "Moderately Effective") return "secondary";
        if (response === "Ineffective") return "destructive";
        return "outline";
    }


  return (
    <Card className="mt-8 shadow-lg print:shadow-none">
      <CardHeader className="bg-muted/50 rounded-t-lg p-4 print:bg-transparent">
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="font-headline text-2xl text-primary">OncoPrecisionAI Analysis Report</CardTitle>
                <CardDescription>Generated on: {generatedDate ? generatedDate.toLocaleDateString() : '...'}</CardDescription>
            </div>
            <div className="text-right">
                <p className="font-semibold">Patient ID</p>
                <p className="text-muted-foreground">{patientId}</p>
            </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {/* Diagnosis & Prognosis */}
        <section>
          <h2 className="text-xl font-semibold font-headline border-b pb-2 mb-3 text-primary">1. Diagnosis & Prognosis</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold">Diagnosis</h3>
              <p className="text-muted-foreground">{analysis.diagnosis}</p>
              {isGeneratingExplanations && !explanations?.diagnosis ? (
                  <ExplanationPlaceholder />
              ) : explanations?.diagnosis && (
                  <p className="text-sm mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md print:bg-white"><strong>Explanation:</strong> {explanations.diagnosis}</p>
              )}
            </div>
            <div>
              <h3 className="font-semibold">Prognosis</h3>
              <p className="text-muted-foreground">{analysis.prognosis}</p>
              {isGeneratingExplanations && !explanations?.prognosis ? (
                  <ExplanationPlaceholder />
              ) : explanations?.prognosis && (
                 <p className="text-sm mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md print:bg-white"><strong>Explanation:</strong> {explanations.prognosis}</p>
              )}
            </div>
          </div>
        </section>

        <Separator />
        
        {/* Risk Stratification */}
        <section>
          <h2 className="text-xl font-semibold font-headline border-b pb-2 mb-3 text-primary">2. Risk Stratification</h2>
          <div className="flex items-center gap-4">
            <h3 className="font-semibold">Predicted Risk:</h3>
            <Badge variant={getRiskBadgeVariant(analysis.riskStratification)} className="text-base px-3 py-1">{analysis.riskStratification}</Badge>
          </div>
          {isGeneratingExplanations && !explanations?.riskStratification ? (
              <ExplanationPlaceholder />
          ) : explanations?.riskStratification && (
              <p className="text-sm mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md print:bg-white"><strong>Rationale:</strong> {explanations.riskStratification}</p>
          )}
        </section>

        <Separator />
        
        {/* Treatment Response */}
        <section>
          <h2 className="text-xl font-semibold font-headline border-b pb-2 mb-3 text-primary">3. Predicted Treatment & Drug Response</h2>
          <div className="space-y-4">
            {analysis.treatmentResponse.map((res, i) => {
              const resExplanation = explanations?.treatmentResponses.find(e => e.treatment === res.treatment)?.explanation;
              return (
                <div key={i} className="p-3 border rounded-lg">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                    <p className="font-semibold">{res.treatment}</p>
                    <div className="flex items-center gap-2">
                        <Badge variant={getResponseBadgeVariant(res.predictedResponse)}>{res.predictedResponse}</Badge>
                        <span className="text-xs text-muted-foreground">({(res.confidence * 100).toFixed(0)}% conf.)</span>
                    </div>
                    <p className="text-sm text-muted-foreground sm:pl-2"><span className="font-medium text-foreground">Evidence:</span> {res.evidence}</p>
                  </div>
                  {res.drugSensitivity && res.drugSensitivity.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-dashed">
                        <h4 className="text-sm font-semibold">Drug Sensitivity (IC50):</h4>
                         <div className="flex flex-wrap gap-4 mt-1">
                            {res.drugSensitivity.map(drug => (
                                <div key={drug.drug} className="flex items-center gap-1.5 text-sm">
                                    <TestTube2 className="h-4 w-4 text-primary/80"/>
                                    <span>{drug.drug}: <strong>{drug.ic50}</strong></span>
                                </div>
                            ))}
                        </div>
                    </div>
                  )}
                  {isGeneratingExplanations && !resExplanation ? (
                    <ExplanationPlaceholder />
                  ) : resExplanation && (
                    <p className="text-sm mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md print:bg-white"><strong><BrainCircuit className="inline h-4 w-4 mr-1"/>AI Rationale:</strong> {resExplanation}</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <Separator />

        {/* Targeted Genes */}
        <section>
          <h2 className="text-xl font-semibold font-headline border-b pb-2 mb-3 text-primary">4. Key Genetic Biomarkers</h2>
          <div className="flex flex-wrap gap-2">
            {analysis.targetedGenes.map(gene => <Badge key={gene} variant="outline">{gene}</Badge>)}
          </div>
        </section>

      </CardContent>
    </Card>
  );
};


export default function ReportGeneratorPage() {
  const [patientId, setPatientId] = useState('');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [explanations, setExplanations] = useState<GenerateReportExplanationOutput | null>(null);
  const [isFetchingPatient, setIsFetchingPatient] = useState(false);
  const [isGeneratingExplanations, setIsGeneratingExplanations] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedDate, setGeneratedDate] = useState<Date | null>(null);
  const { toast } = useToast();

  const handleGenerateReport = async (withExplanation: boolean) => {
    setError(null);
    setAnalysisResult(null);
    setExplanations(null);
    setGeneratedDate(null);

    if (!patientId) {
      setError("Please enter a Patient ID.");
      return;
    }
    
    setIsFetchingPatient(true);
    setIsGeneratingExplanations(false);

    try {
        const storedRecords = localStorage.getItem("patientRecords");
        const allRecords: PatientRecord[] = storedRecords ? JSON.parse(storedRecords) : patientRecords;
        const record = allRecords.find((r: PatientRecord) => r.patientId === patientId);

        if (!record) {
            setError(`No record found for Patient ID "${patientId}".`);
            setIsFetchingPatient(false);
            return;
        }

        if (record.analysisStatus !== 'Completed' || !record.analysisResult) {
            setError(`No completed analysis found for Patient ID "${patientId}". Please run the analysis from the Records page first.`);
            setIsFetchingPatient(false);
            return;
        }
        
        setAnalysisResult(record.analysisResult);
        setGeneratedDate(new Date()); // Set date only on client-side action
        setIsFetchingPatient(false);
        
        if (withExplanation) {
            setIsGeneratingExplanations(true);
            toast({ title: "Generating Explanations...", description: "AI is analyzing the results. This may take a moment." });
            
            const explanationResult = await getExplanationsForReport(record.analysisResult);

            if ('error' in explanationResult) {
                setError(explanationResult.error);
                toast({ variant: "destructive", title: "AI Error", description: explanationResult.error });
            } else {
                setExplanations(explanationResult);
                toast({ title: "Explanations Generated", description: "AI-powered explanations have been added to the report." });
            }
            setIsGeneratingExplanations(false);
        }

    } catch (err) {
        console.error("Error fetching patient for report: ", err);
        setError("An error occurred while fetching the patient data.");
        toast({ variant: "destructive", title: "Error", description: "Failed to retrieve patient data." });
    } finally {
        setIsFetchingPatient(false);
    }
  };

  const isLoading = isFetchingPatient || isGeneratingExplanations;

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="print:hidden">
        <PageHeader
            title="Medical Report Generator"
            description="Generate a detailed analysis report for a patient with completed results."
            icon={FileSignature}
        />
        <Card>
            <CardContent className="pt-6">
            <div className="max-w-md space-y-4">
                <div>
                <Label htmlFor="patient-id-report" className="font-semibold">Patient ID</Label>
                <Input
                    id="patient-id-report"
                    placeholder="Enter Patient ID (e.g., P00123)"
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="mt-1"
                />
                </div>
                <div className="flex gap-2">
                <Button onClick={() => handleGenerateReport(false)} disabled={isLoading || !patientId}>
                    {isFetchingPatient && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate Report
                </Button>
                <Button onClick={() => handleGenerateReport(true)} disabled={isLoading || !patientId} variant="outline">
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate with AI Explanations
                </Button>
                </div>
            </div>
            </CardContent>
        </Card>
      </div>
      
      {isFetchingPatient && (
          <div className="flex items-center justify-center text-muted-foreground p-8 print:hidden">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Fetching patient data...</span>
          </div>
      )}

      {error && (
        <Alert variant="destructive" className="print:hidden">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {analysisResult && (
        <div>
            <div className="flex justify-end mb-4 print:hidden">
                <Button onClick={() => window.print()} variant="outline">
                    <Printer className="mr-2 h-4 w-4" />
                    Print / Download PDF
                </Button>
            </div>
            <ReportDisplay 
                patientId={patientId} 
                analysis={analysisResult} 
                explanations={explanations}
                isGeneratingExplanations={isGeneratingExplanations}
                generatedDate={generatedDate}
            />
        </div>
      )}
    </div>
  );
}
