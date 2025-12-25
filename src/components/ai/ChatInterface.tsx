
"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bot, User, Send, HelpCircle, MessageSquareQuote, BookOpen, Loader2, AlertTriangle, UploadCloud, FileText, XCircle, ClipboardCheck, Stethoscope, TrendingUp, Lightbulb, CheckSquare, BookText, Microscope, ClipboardList, GraduationCap, Sparkle, ShieldAlert, Check, PlusCircle, Mic, MicOff, SquareKanban, Download } from 'lucide-react';
import { processAiRequest, AiTool, AiRequest, AiResponse } from '@/app/(app)/molecular-tumor-board-assistant/actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDropzone } from 'react-dropzone';
import { type PatientRecord, type AnalysisResult, patientRecords } from "@/lib/mock-data";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';


interface Message {
  id: string;
  sender: 'user' | 'ai';
  content: string | React.ReactNode;
  tool?: AiTool;
  timestamp: Date;
}

interface StoredDocument {
  name: string;
  dataUri: string;
}

const MAX_REPORT_SIZE = 10 * 1024 * 1024; // 10MB
const GUIDELINES_STORAGE_KEY = "mtbAssistantGuidelines";
const SOURCES_STORAGE_KEY = "mtbAssistantDataSources";
const ALLOWED_FILE_TYPES = {
    'application/pdf': ['.pdf'],
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
};


const samplePrompts = [
  { tool: "diagnose_prognose_report", text: "Summarize this patient's report." },
  { tool: "explain_prediction", text: "Why is patient P00123 considered low risk?" },
  { tool: "summarize_literature", text: "What are the latest NCCN guidelines for HER2-negative breast cancer?" },
  { tool: "clinical_question", text: "What are the treatment options for a patient with a KRAS G12C mutation?" },
];

// Helper component to render sample prompts
const SamplePrompts: React.FC<{ onPromptSelect: (prompt: string, tool: AiTool) => void }> = ({ onPromptSelect }) => (
    <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {samplePrompts.map((prompt, index) => (
                <button
                    key={index}
                    onClick={() => onPromptSelect(prompt.text, prompt.tool as AiTool)}
                    className="p-3 text-left bg-muted/50 hover:bg-muted rounded-lg transition-colors border text-sm"
                >
                    <p className="font-semibold">{prompt.text}</p>
                    <p className="text-xs text-muted-foreground mt-1">Tool: {prompt.tool.replace(/_/g, ' ')}</p>
                </button>
            ))}
        </div>
    </div>
);


// Helper component to render timestamp client-side
const ChatMessageTimestamp: React.FC<{ timestamp: Date, baseClassName: string }> = ({ timestamp, baseClassName }) => {
  const [clientFormattedTime, setClientFormattedTime] = useState<string>('');

  useEffect(() => {
    setClientFormattedTime(timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, [timestamp]);

  return (
    <p className={baseClassName}>
      {clientFormattedTime}
    </p>
  );
};

// --- Download Logic ---
const extractTextFromReactNode = (node: React.ReactNode): string => {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (node === null || typeof node === 'boolean' || typeof node === 'undefined') return '';
  if (Array.isArray(node)) return node.map(extractTextFromReactNode).join('');

  if (React.isValidElement(node) && node.props.children) {
    return extractTextFromReactNode(node.props.children);
  }
  return '';
};

const formatResponseForDownload = (response: AiResponse): string => {
  let content = '';
  if (response.answer) content += `Answer:\n${response.answer}\n\n`;
  if (response.explanation) content += `Explanation:\n${response.explanation}\n\n`;
  if (response.literatureSummary) content += `Literature Summary:\n${response.literatureSummary}\n\n`;
  if (response.supportingEvidence?.length) content += `Supporting Evidence:\n- ${response.supportingEvidence.join('\n- ')}\n\n`;

  if (response.tumorBoardSummary) {
    const summary = response.tumorBoardSummary;
    content += '--- MOLECULAR TUMOR BOARD SUMMARY ---\n\n';
    content += `1. INTEGRATED DIAGNOSIS\n`;
    content += `   Histology: ${summary.integratedDiagnosis.histology}\n`;
    content += `   Molecular Subtype: ${summary.integratedDiagnosis.molecularSubtype}\n`;
    content += `   Molecular Profile:\n`;
    summary.integratedDiagnosis.molecularProfile.forEach(p => {
      content += `     - Finding: ${p.finding} (Tier: ${p.tier})\n       Significance: ${p.significance}\n`;
    });
    content += `\n2. PROGNOSTIC OUTLOOK\n`;
    content += `   Summary: ${summary.prognosticOutlook.summary}\n`;
    content += `   Key Factors: ${summary.prognosticOutlook.keyFactors.join(', ')}\n`;
    content += `\n3. TREATMENT PLAN\n`;
    content += `   Standard of Care: \n     - ${summary.treatmentPlan.standardOfCare.join('\n     - ')}\n`;
    content += `   Systemic Therapy Options:\n`;
    summary.treatmentPlan.systemicTherapyOptions.forEach(t => {
      content += `     - Option: ${t.option} (${t.guidelineSource})\n       Rationale: ${t.rationale}\n`;
    });
    content += `   Clinical Trial Suggestions: ${summary.treatmentPlan.clinicalTrialSuggestions}\n`;
    content += `\n4. RECOMMENDATIONS\n - ${summary.recommendations.join('\n - ')}\n`;
    content += `\n5. KEY TAKEAWAYS\n - ${summary.keyTakeaways.join('\n - ')}\n`;
    content += `\nDisclaimer: ${summary.disclaimer}\n`;
  }
  
  if(response.therapyRecommendation) {
    const recommendation = response.therapyRecommendation;
    content += '--- ADJUVANT THERAPY RECOMMENDATION ---\n\n';
    content += `Case Summary:\n${recommendation.caseSummary}\n\n`;
    content += 'Therapy Comparison:\n';
    recommendation.therapyComparison.forEach(opt => {
        content += `\n- ${opt.therapy} (Source: ${opt.evidenceSource})\n`;
        content += `  Pros:\n    - ${opt.pros.join('\n    - ')}\n`;
        content += `  Cons:\n    - ${opt.cons.join('\n    - ')}\n`;
    });
    content += `\nRecommendation:\n${recommendation.recommendation}\n`;
    content += `\nDiscussion Points:\n- ${recommendation.discussionPoints.join('\n- ')}\n`;
  }

  if (response.literatureLinks?.length) content += `\n\nReferences:\n- ${response.literatureLinks.join('\n- ')}`;
  
  // If content is still empty, try a generic text extraction from the content prop
  if (!content.trim() && response) {
      return extractTextFromReactNode(response);
  }

  return content;
};


export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTool, setSelectedTool] = useState<AiTool>("diagnose_prognose_report");
  const [uploadedReports, setUploadedReports] = useState<StoredDocument[]>([]);
  
  // For 'explain_prediction'
  const [explainPatientId, setExplainPatientId] = useState('');

  // State for Clinical Question tool & Adjuvant Therapy
  const [dataSummary, setDataSummary] = useState('');

  // State for Summarize Literature tool
  const [modelPredictions, setModelPredictions] = useState('');
  const [clinicalQuestions, setClinicalQuestions] = useState('');

  // Persistent state
  const [customGuidelines, setCustomGuidelines] = useState('');
  const [persistentDocuments, setPersistentDocuments] = useState<StoredDocument[]>([]);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null); // To store SpeechRecognition instance
  const [speechApiSupported, setSpeechApiSupported] = useState(false);

  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check for browser support on component mount
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechApiSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setInputMessage(inputMessage + finalTranscript + interimTranscript);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted') {
            console.log("Speech recognition aborted by user.");
            setIsListening(false);
            return;
        }
        console.error("Speech recognition error", event.error);
        toast({ variant: 'destructive', title: "Voice Error", description: `An error occurred: ${event.error}` });
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
        setSpeechApiSupported(false);
    }
  }, [toast, inputMessage]);

  useEffect(() => {
    setMessages([
      {
        id: 'initial-ai-message',
        sender: 'ai',
        content: "Hello! I'm OncoPrecisionAI's assistant. How can I help you today? Select a tool, optionally upload session-specific patient reports, and provide the necessary information. I will automatically use documents from your knowledge base.",
        timestamp: new Date(),
      }
    ]);

    // Load persistent data from local storage
    const savedGuidelines = localStorage.getItem(GUIDELINES_STORAGE_KEY);
    if (savedGuidelines) setCustomGuidelines(savedGuidelines);
    
    const savedSources = localStorage.getItem(SOURCES_STORAGE_KEY);
    if (savedSources) setPersistentDocuments(JSON.parse(savedSources));

  }, []);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  const onDropReport = useCallback((acceptedFiles: File[], fileRejections: FileRejection[]) => {
    if (fileRejections.length > 0) {
        fileRejections.forEach(rejection => {
            toast({
                variant: 'destructive',
                title: "File Upload Error",
                description: rejection.errors[0].message
            });
        });
        return;
    }

    const newFiles: StoredDocument[] = [];
    const filePromises = acceptedFiles.map(file => {
        return new Promise((resolve, reject) => {
            if (!Object.values(ALLOWED_FILE_TYPES).flat().some(type => file.name.endsWith(type)) && !Object.keys(ALLOWED_FILE_TYPES).includes(file.type)) {
                toast({ variant: "destructive", title: "Invalid File Type", description: `${file.name} is not a supported file type.` });
                reject();
                return;
            }
            if (file.size > MAX_REPORT_SIZE) {
                toast({ variant: "destructive", title: "File Too Large", description: `${file.name} is larger than ${MAX_REPORT_SIZE / (1024*1024)}MB.` });
                reject();
                return;
            }
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, dataUri: reader.result as string });
            reader.onerror = () => {
                toast({ variant: "destructive", title: "File Read Error", description: `Could not read ${file.name}.`});
                reject();
            };
            reader.readAsDataURL(file);
        });
    });

    Promise.all(filePromises).then((results) => {
        const successfulFiles = results.filter(r => r) as StoredDocument[];
        if (successfulFiles.length > 0) {
            setUploadedReports(prev => [...prev, ...successfulFiles]);
            toast({
              title: "Session Files Uploaded",
              description: `${successfulFiles.length} new document(s) are ready for this session.`,
            });
        }
    }).catch(() => {
        // Errors are handled via toasts inside the promise
    });
  }, [toast]);


  const { getRootProps: getReportRootProps, getInputProps: getReportInputProps, isDragActive: isReportDragActive } = useDropzone({
    onDrop: onDropReport,
    multiple: true,
    accept: ALLOWED_FILE_TYPES,
  });

  const handleRemoveReport = (index: number) => {
    const removedFile = uploadedReports[index];
    setUploadedReports(prev => prev.filter((_, i) => i !== index));
    toast({
      title: "Session Report Removed",
      description: `${removedFile.name} has been cleared.`,
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isListening) {
      recognitionRef.current?.stop();
    }
    const messageContent = inputMessage || (selectedTool === 'diagnose_prognose_report' ? 'Analyze the uploaded report(s).' : '');
    if (!messageContent.trim()) {
        if(selectedTool !== 'recommend_adjuvant_therapy' || !dataSummary.trim()){
            return;
        }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: selectedTool === 'recommend_adjuvant_therapy' ? `Question: ${messageContent}\n\nCase Summary:\n${dataSummary}` : messageContent,
      tool: selectedTool,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    
    let patientForAnalysis: PatientRecord | null = null;
    
    // --- Pre-flight checks and data fetching for specific tools ---
    if (selectedTool === "explain_prediction") {
      if (!explainPatientId.trim()) {
        const aiMessage: Message = {
            id: Date.now().toString() + '-ai-error',
            sender: 'ai',
            content: <div className="text-destructive flex items-start gap-2"><AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" /><p>Please enter a Patient ID before asking a question.</p></div>,
            timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
        return;
      }
      
      setIsLoading(true);
      try {
        const storedRecords = localStorage.getItem("patientRecords");
        const allRecords: PatientRecord[] = storedRecords ? JSON.parse(storedRecords) : patientRecords;
        const foundPatient = allRecords.find(p => p.patientId === explainPatientId);

        if (!foundPatient || foundPatient.analysisStatus !== 'Completed' || !foundPatient.analysisResult) {
            const aiMessage: Message = {
              id: Date.now().toString() + '-ai-error',
              sender: 'ai',
              content: <div className="text-destructive flex items-start gap-2"><AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" /><p>{`I could not find a completed analysis for Patient ID "${explainPatientId}". Please check the ID or run the analysis from the Records page.`}</p></div>,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, aiMessage]);
            setIsLoading(false);
            return;
        }
        patientForAnalysis = foundPatient;
      } catch (err) {
        console.error("Error fetching patient for AI assistant:", err);
        const aiMessage: Message = {
          id: Date.now().toString() + '-ai-error',
          sender: 'ai',
          content: <div className="text-destructive flex items-start gap-2"><AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" /><p>An error occurred while fetching patient data.</p></div>,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
        setIsLoading(false);
        return;
      }
    }
    // --- End pre-flight checks ---

    setIsLoading(true);

    const aiRequestPayload: AiRequest = {
      tool: selectedTool,
      message: messageContent,
      reportDataUris: uploadedReports.map(r => r.dataUri),
      persistentDataUris: persistentDocuments.map(d => d.dataUri),
      customGuidelines: customGuidelines,
      // 'explain_prediction' inputs
      patientId: patientForAnalysis?.patientId,
      analysisResults: patientForAnalysis?.analysisResult,
      // 'clinical_question' inputs
      dataSummary: selectedTool === "clinical_question" ? dataSummary : undefined,
       // 'recommend_adjuvant_therapy' inputs
      patientSummary: selectedTool === "recommend_adjuvant_therapy" ? dataSummary : undefined,
      // 'summarize_literature' inputs
      modelPredictions: selectedTool === "summarize_literature" ? modelPredictions || (messageContent) : undefined,
      clinicalQuestions: selectedTool === "summarize_literature" ? clinicalQuestions : undefined,
    };

    try {
      const response: AiResponse = await processAiRequest(aiRequestPayload);
      let aiContent: React.ReactNode;
      let rawResponseForDownload: AiResponse = response;

      if (response.error) {
        aiContent = (
          <div className="text-destructive flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Error:</p>
              <p>{response.error}</p>
            </div>
          </div>
        );
        toast({ variant: "destructive", title: "AI Error", description: response.error });
      } else {
        aiContent = (
          <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-headline prose-headings:text-primary prose-a:text-primary hover:prose-a:text-primary/80 prose-strong:text-foreground">
            {response.answer && <ReactMarkdown remarkPlugins={[remarkGfm]}>{response.answer}</ReactMarkdown>}

            {response.explanation && (
              <section>
                  <div className="flex items-center gap-2 mb-1.5 not-prose">
                      <Lightbulb className="h-5 w-5 text-primary flex-shrink-0" />
                      <h4 className="font-semibold text-base text-primary">Explanation</h4>
                  </div>
                  <p className="pl-7 whitespace-pre-wrap text-foreground/90 not-prose">{response.explanation}</p>
              </section>
            )}
            
            {response.literatureSummary && (
                <section>
                     <div className="flex items-center gap-2 mb-1.5 not-prose">
                        <BookOpen className="h-5 w-5 text-primary flex-shrink-0" />
                        <h4 className="font-semibold text-base text-primary">Literature Summary</h4>
                    </div>
                    <div className="pl-7">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{response.literatureSummary}</ReactMarkdown>
                    </div>
                </section>
            )}
            
            {response.supportingEvidence && Array.isArray(response.supportingEvidence) && response.supportingEvidence.length > 0 && (
                <section>
                    <div className="flex items-center gap-2 mb-1.5 not-prose">
                        <CheckSquare className="h-5 w-5 text-primary flex-shrink-0" />
                        <h4 className="font-semibold text-base text-primary">Supporting Factors</h4>
                    </div>
                    <ul className="space-y-1.5 pl-7 not-prose">
                        {response.supportingEvidence.map((evidence, i) => (
                          <li key={i} className="flex items-start gap-2 text-foreground/90">
                            <CheckSquare className="h-3.5 w-3.5 mt-1 text-green-500 flex-shrink-0" />
                            <span>{evidence}</span>
                          </li>
                        ))}
                    </ul>
                </section>
            )}
            
            {response.tumorBoardSummary && (
              <div className="space-y-4 not-prose">
                  <Card className="bg-primary/5 border-primary/20">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-primary"><Microscope /> 1. Integrated Diagnosis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div>
                            <p className="font-semibold">Histology:</p>
                            <p className="text-muted-foreground">{response.tumorBoardSummary.integratedDiagnosis.histology}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Molecular Subtype:</p>
                            <p className="text-muted-foreground">{response.tumorBoardSummary.integratedDiagnosis.molecularSubtype}</p>
                        </div>
                        <div>
                            <p className="font-semibold mb-1">Molecular Profile:</p>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Finding</TableHead>
                                        <TableHead>Significance</TableHead>
                                        <TableHead>Tier</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {response.tumorBoardSummary.integratedDiagnosis.molecularProfile.map((p, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="font-medium">{p.finding}</TableCell>
                                            <TableCell>{p.significance}</TableCell>
                                            <TableCell><Badge variant="secondary">{p.tier}</Badge></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><TrendingUp /> 2. Prognostic Outlook</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-foreground/90 italic">{response.tumorBoardSummary.prognosticOutlook.summary}</p>
                        <div>
                            <p className="font-semibold mb-1">Key Factors:</p>
                             <ul className="list-disc list-inside space-y-1">
                                {response.tumorBoardSummary.prognosticOutlook.keyFactors.map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                        </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><ClipboardList /> 3. Treatment Planning Checklist</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="font-semibold mb-1">Standard of Care (NCCN/ESGO-based):</p>
                             <ul className="list-disc list-inside space-y-1">
                                {response.tumorBoardSummary.treatmentPlan.standardOfCare.map((s, i) => <li key={i}>{s}</li>)}
                            </ul>
                        </div>
                        <div>
                            <p className="font-semibold mb-1">Systemic Therapy Options (Advanced/Recurrent):</p>
                            <Table>
                                <TableHeader><TableRow><TableHead>Option</TableHead><TableHead>Rationale</TableHead><TableHead>Source</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {response.tumorBoardSummary.treatmentPlan.systemicTherapyOptions.map((t, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="font-medium">{t.option}</TableCell>
                                            <TableCell>{t.rationale}</TableCell>
                                            <TableCell><Badge variant={t.guidelineSource.includes("Category") ? "default" : "outline"}>{t.guidelineSource}</Badge></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                         <div>
                            <p className="font-semibold">Clinical Trial Search Tags:</p>
                            <p className="text-muted-foreground text-xs font-mono p-2 bg-muted rounded-md mt-1">{response.tumorBoardSummary.treatmentPlan.clinicalTrialSuggestions}</p>
                        </div>
                    </CardContent>
                  </Card>
                   <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><GraduationCap /> 4. Recommended Next Steps</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-1.5">
                            {response.tumorBoardSummary.recommendations.map((r, i) => (
                                <li key={i} className="flex items-start gap-2"><Check className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />{r}</li>
                            ))}
                        </ul>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><Sparkle /> 5. Key Takeaways</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-1.5">
                            {response.tumorBoardSummary.keyTakeaways.map((t, i) => (
                                <li key={i} className="flex items-start gap-2"><Check className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />{t}</li>
                            ))}
                        </ul>
                    </CardContent>
                  </Card>
                  <Alert variant="destructive" className="bg-amber-50 border-amber-300 text-amber-800 [&>svg]:text-amber-700">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle className="font-semibold">Disclaimer</AlertTitle>
                    <AlertDescription>
                      {response.tumorBoardSummary.disclaimer}
                    </AlertDescription>
                  </Alert>
              </div>
            )}

            {response.therapyRecommendation && (
                <div className="space-y-4 not-prose">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Stethoscope/> Case Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{response.therapyRecommendation.caseSummary}</p>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><SquareKanban/> Therapy Comparison</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {response.therapyRecommendation.therapyComparison.map((opt, i) => (
                                <div key={i} className="border p-3 rounded-lg">
                                    <h4 className="font-bold text-base mb-2">{opt.therapy}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <p className="font-semibold text-green-600 mb-1">Pros</p>
                                            <ul className="list-disc list-inside space-y-1 text-sm">
                                                {opt.pros.map((p, j) => <li key={j}>{p}</li>)}
                                            </ul>
                                        </div>
                                         <div>
                                            <p className="font-semibold text-red-600 mb-1">Cons</p>
                                            <ul className="list-disc list-inside space-y-1 text-sm">
                                                {opt.cons.map((c, j) => <li key={j}>{c}</li>)}
                                            </ul>
                                        </div>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">Source: {opt.evidenceSource}</p>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Sparkle/> Recommendation</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <ReactMarkdown className="prose prose-sm dark:prose-invert max-w-none" remarkPlugins={[remarkGfm]}>{response.therapyRecommendation.recommendation}</ReactMarkdown>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><GraduationCap/> Discussion Points</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="list-disc list-inside space-y-1">
                                {response.therapyRecommendation.discussionPoints.map((d, i) => <li key={i}>{d}</li>)}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            )}

            {(response.literatureLinks && Array.isArray(response.literatureLinks) && response.literatureLinks.length > 0) && (
              <section>
                <div className="flex items-center gap-2 mb-1.5 not-prose">
                    <BookText className="h-5 w-5 text-primary flex-shrink-0" />
                    <h4 className="font-semibold text-base text-primary">References</h4>
                </div>
                <ul className="space-y-1.5 pl-7 not-prose">
                  {response.literatureLinks.map((link, i) => (
                    <li key={i}>
                        <a href={link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline underline-offset-2 break-all">{link}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }
      
      const aiMessage: Message = {
        id: Date.now().toString() + '-ai',
        sender: 'ai',
        content: aiContent,
        timestamp: new Date(),
        // We store the raw response object on the message so we can use it for download
        // This is a trick; we won't render this prop.
        // @ts-ignore
        rawResponse: rawResponseForDownload
      };
      setMessages(prev => [...prev, aiMessage]);

    } catch (error) {
      console.error("Failed to get AI response:", error);
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
      const aiMessage: Message = {
        id: Date.now().toString() + '-ai-error',
        sender: 'ai',
        content: (
          <div className="text-destructive flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
            <p>Sorry, I encountered an error: {errorMessage}</p>
          </div>
        ),
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);
      toast({ variant: "destructive", title: "AI Communication Error", description: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handlePromptSelect = (prompt: string, tool: AiTool) => {
    setSelectedTool(tool);
    setInputMessage(prompt);
  };
  
  const handleVoiceInput = () => {
    if (!speechApiSupported) {
      toast({
        variant: "destructive",
        title: "Unsupported Browser",
        description: "Your browser does not support voice recognition.",
      });
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
    setIsListening(!isListening);
  };

  const handleDownload = (msg: Message) => {
    // @ts-ignore - retrieve our raw response from the message object
    const rawResponse = msg.rawResponse as AiResponse;
    const content = rawResponse ? formatResponseForDownload(rawResponse) : extractTextFromReactNode(msg.content);
    
    if (!content) {
      toast({ variant: 'destructive', title: 'Download Failed', description: 'Could not extract content to download.' });
      return;
    }
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `OncoPrecisionAI-Response-${msg.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({ title: 'Download Started', description: 'The response has been saved as a text file.' });
  };

  const renderToolSpecificInputs = () => {
    switch (selectedTool) {
      case "clinical_question":
        return (
          <>
            <Textarea
              placeholder="Provide a brief summary of relevant patient data (optional)..."
              value={dataSummary}
              onChange={(e) => setDataSummary(e.target.value)}
              rows={3}
              aria-label="Data summary"
            />
          </>
        );
      case "recommend_adjuvant_therapy":
        return (
          <>
            <Textarea
              placeholder="Provide a detailed patient case summary here. Include diagnosis, staging, genetic markers, neoadjuvant therapy, and response..."
              value={dataSummary}
              onChange={(e) => setDataSummary(e.target.value)}
              rows={4}
              aria-label="Patient case summary"
            />
          </>
        );
      case "explain_prediction":
        return (
          <div className="space-y-1">
            <Label htmlFor="patient-id-explain">Patient ID</Label>
            <Input
              id="patient-id-explain"
              placeholder="Enter Patient ID (e.g., P00123)"
              value={explainPatientId}
              onChange={(e) => setExplainPatientId(e.target.value)}
            />
             <p className="text-xs text-muted-foreground px-1">
              Enter the ID for a patient with a completed analysis.
            </p>
          </div>
        );
      case "summarize_literature":
        return (
          <div className="space-y-2">
            <Textarea 
              placeholder="Model Predictions (e.g., Patient is Luminal A, high risk of recurrence)" 
              value={modelPredictions}
              onChange={(e) => setModelPredictions(e.target.value)}
              rows={3}
              aria-label="Model predictions for literature summary"
            />
            <Textarea 
              placeholder="Specific clinical questions to guide literature search (optional)" 
              value={clinicalQuestions}
              onChange={(e) => setClinicalQuestions(e.target.value)}
              rows={2}
              aria-label="Clinical questions for literature summary"
            />
          </div>
        );
      case "diagnose_prognose_report":
        return (
           <Alert>
              <ClipboardCheck className="h-4 w-4" />
              <AlertTitle>Analyze New Report</AlertTitle>
              <AlertDescription>
                Upload one or more session-specific documents (PDFs, images). You can also ask a question in the message box below (or leave it empty). Your persistent documents from the AI Configuration page will be used automatically.
              </AlertDescription>
            </Alert>
        );
      default:
        return null;
    }
  };
  
  const toolOptions = [
    { value: "diagnose_prognose_report", label: "Analyze New Report(s)", icon: ClipboardCheck },
    { value: "recommend_adjuvant_therapy", label: "Recommend Adjuvant Therapy", icon: SquareKanban },
    { value: "explain_prediction", label: "Explain Patient Analysis", icon: MessageSquareQuote },
    { value: "clinical_question", label: "Ask General Question", icon: HelpCircle },
    { value: "summarize_literature", label: "Summarize Literature", icon: BookOpen },
  ];
  
  const isSendDisabled = isLoading || 
    (selectedTool !== "diagnose_prognose_report" && !inputMessage.trim() && (selectedTool !== "recommend_adjuvant_therapy" || !dataSummary.trim())) ||
    (selectedTool === "diagnose_prognose_report" && (uploadedReports.length === 0 && persistentDocuments.length === 0) && !inputMessage.trim()) ||
    (selectedTool === "explain_prediction" && !explainPatientId.trim());

  return (
    <Card className="w-full h-full flex flex-col shadow-xl">
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-end gap-2 group ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                {msg.sender === 'ai' && (
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src="/ai-avatar.png" alt="AI Avatar" data-ai-hint="robot face" />
                    <AvatarFallback><Bot /></AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`max-w-[85%] lg:max-w-[75%] p-3 rounded-xl shadow break-words relative ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground rounded-br-none'
                      : 'bg-muted text-card-foreground rounded-bl-none'
                  }`}
                >
                   {msg.sender === 'ai' && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleDownload(msg)}
                        aria-label="Download response"
                      >
                        <Download className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    )}
                  {typeof msg.content === 'string' ? <p className="text-sm whitespace-pre-wrap">{msg.content}</p> : msg.content}
                  <ChatMessageTimestamp 
                    timestamp={msg.timestamp} 
                    baseClassName={`text-xs mt-1 ${msg.sender === 'user' ? 'text-primary-foreground/70 text-right' : 'text-muted-foreground/70'}`}
                  />
                </div>
                {msg.sender === 'user' && (
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src="/user-avatar.png" alt="User Avatar" data-ai-hint="person silhouette" />
                    <AvatarFallback><User /></AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-end gap-2">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src="/ai-avatar.png" alt="AI Avatar" data-ai-hint="robot face" />
                  <AvatarFallback><Bot /></AvatarFallback>
                </Avatar>
                <div className="max-w-[70%] p-3 rounded-xl shadow bg-muted text-muted-foreground rounded-bl-none">
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          {messages.length <= 1 && !isLoading && (
            <SamplePrompts onPromptSelect={handlePromptSelect} />
          )}
        </ScrollArea>
        <form onSubmit={handleSendMessage} className="border-t p-4 space-y-3 bg-background">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ai-tool-select" className="text-sm font-medium mb-1 block">AI Tool</Label>
              <Select value={selectedTool} onValueChange={(value: AiTool) => setSelectedTool(value)}>
                <SelectTrigger id="ai-tool-select" className="w-full">
                  <SelectValue placeholder="Select a tool" />
                </SelectTrigger>
                <SelectContent>
                  {toolOptions.map(tool => (
                    <SelectItem key={tool.value} value={tool.value}>
                      <div className="flex items-center gap-2">
                        <tool.icon className="h-4 w-4 text-muted-foreground" />
                        <span>{tool.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="report-dropzone" className="text-sm font-medium mb-1 block">Session Documents (PDF, PNG, JPG)</Label>
              <div
                {...getReportRootProps()}
                id="report-dropzone"
                className={`relative flex items-center justify-center w-full p-2 min-h-10 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors
                  ${isReportDragActive ? 'border-primary bg-primary/10' : 'border-border bg-muted/50'}
                  ${selectedTool === "diagnose_prognose_report" && uploadedReports.length === 0 && persistentDocuments.length === 0 ? 'border-destructive' : ''}
                  `}
              >
                <input {...getReportInputProps()} />
                 <div className="flex flex-col items-center justify-center text-center">
                  <UploadCloud className={`w-5 h-5 mb-1 ${isReportDragActive ? 'text-primary' : 'text-muted-foreground'}`} />
                  {isReportDragActive ? (
                    <p className="text-primary text-xs">Drop files here...</p>
                  ) : (
                    <p className="text-muted-foreground text-xs">
                      Drag & drop temporary files
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {uploadedReports.length > 0 && (
            <div className="space-y-2">
                <Label className="text-sm font-medium">Uploaded Session Documents</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {uploadedReports.map((report, index) => (
                         <Card key={index} className="p-2 bg-green-500/10 border-green-500/30 flex items-center">
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="h-5 w-5 text-green-700 flex-shrink-0" />
                              <span className="text-sm font-medium text-green-700 truncate" title={report.name}>{report.name}</span>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => handleRemoveReport(index)} aria-label={`Remove ${report.name}`} className="flex-shrink-0 h-7 w-7">
                              <XCircle className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </Card>
                    ))}
                </div>
            </div>
          )}

          <div className="space-y-2">
            {renderToolSpecificInputs()}
          </div>
          
          <div className="flex items-center gap-2">
            <Textarea
              placeholder={selectedTool === 'diagnose_prognose_report' ? 'Ask a specific question about the report (optional)...' : 'Type your question here...'}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              rows={1}
              className="flex-1 resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!isSendDisabled) {
                    handleSendMessage(e as any);
                  }
                }
              }}
            />
            {speechApiSupported && (
              <Button type="button" size="icon" variant={isListening ? "destructive" : "outline"} className="h-10 w-10 flex-shrink-0" onClick={handleVoiceInput}>
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span className="sr-only">{isListening ? "Stop listening" : "Start listening"}</span>
              </Button>
            )}
            <Button type="submit" size="icon" className="h-10 w-10 flex-shrink-0" disabled={isSendDisabled}>
              <Send className="h-4 w-4" />
              <span className="sr-only">Send Message</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
