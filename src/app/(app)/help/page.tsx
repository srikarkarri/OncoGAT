
import { PageHeader } from "@/components/PageHeader";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LifeBuoy, BookCheck, ShieldCheck, HelpCircle, type LucideIcon, LayoutDashboard, FileUp, Cpu, Database, FileSignature, Bot, NotebookPen } from "lucide-react";
import React from "react";

const documentationItems = [
  {
    icon: LayoutDashboard,
    title: "Dashboard Overview",
    description: "Monitor active patients, prediction accuracy, and system performance at a glance.",
    features: [
      "View real-time patient statistics and system metrics",
      "Track prediction accuracy and processing times",
      "Monitor data upload and processing status",
    ],
  },
  {
    icon: FileUp,
    title: "Patient Data Upload",
    description: "Upload multi-omics data files for analysis.",
    features: [
      "Drag and drop files or click 'Choose Files'",
      "Supported formats: .csv, .tsv, .pdf, .txt, .vcf, .bed, .seg",
      "Maximum file size: 100MB per file",
      "Files are automatically processed and validated",
    ],
  },
   {
    icon: Database,
    title: "Patient Records",
    description: "Manage and track all patient data in one place.",
    features: [
      "View a comprehensive list of all patient records",
      "Filter and search for specific patients",
      "Check the analysis status (Pending, In Progress, Completed)",
      "Initiate or re-run AI analysis pipelines",
    ],
  },
  {
    icon: FileSignature,
    title: "Report Generator",
    description: "Create formal, printable reports from analysis results.",
    features: [
      "Generate reports for any patient with a completed analysis",
      "Optionally include detailed AI-generated explanations",
      "Print directly or save as a PDF for EMRs",
      "Includes all key findings, from diagnosis to drug sensitivity",
    ],
  },
  {
    icon: Bot,
    title: "MTB Assistant",
    description: "Interact with the AI to get deeper insights.",
    features: [
      "Analyze uploaded clinical PDF reports for a tumor-board-style summary",
      "Ask for detailed explanations of specific analysis results",
      "Query for the latest clinical guidelines or research",
      "Use voice commands for hands-free interaction",
    ],
  },
  {
    icon: NotebookPen,
    title: "AI Configuration",
    description: "Customize the AI's behavior and knowledge base.",
    features: [
      "Provide custom instructions to guide the AI's tone and output",
      "Upload your own PDFs (research, SOPs) to create a persistent knowledge base",
      "All configuration is saved locally in your browser",
      "Changes take effect immediately in the MTB Assistant",
    ],
  },
];

const faqs = [
  {
    question: "What is OncoPrecisionAI?",
    answer: "OncoPrecisionAI is a sophisticated platform that leverages AI to provide precision oncology insights. It helps clinicians and researchers analyze complex omics data for breast cancer subtype classification, survival prognosis, and treatment response prediction."
  },
  {
    question: "How do I start an analysis for a new patient?",
    answer: "First, go to the 'Upload Data' page to create a new patient record and upload their data files. Once the record is created, go to the 'Patient Records' page. Find the patient (their status will be 'Pending') and from the actions menu, select 'Run Analysis'."
  },
  {
    question: "What is the difference between the 'Dashboard' and 'Patient Records' pages?",
    answer: "The 'Dashboard' provides a high-level, aggregate view of your entire patient cohort, showing overall statistics and trends. The 'Patient Records' page is a detailed list of every individual patient, where you can manage them one by one."
  },
  {
    question: "Can I use the MTB Assistant without uploading a report?",
    answer: "Yes. You can use the 'Ask General Question' and 'Summarize Literature' tools to ask clinical questions or get research summaries without needing to upload a specific report for that session. The assistant will use its built-in knowledge and any documents you've stored in the 'AI Configuration' page."
  },
   {
    question: "Are the documents and guidelines I set in 'AI Configuration' available on other computers?",
    answer: "No. Currently, all custom guidelines and uploaded knowledge base documents are stored in your browser's local storage. This means they are only available on the device and in the browser you used to save them. For a cloud-synced solution, a backend like Firebase Cloud Storage would be required."
  },
];

const GuidelineCategory = ({ title, institution, items }: { title: string, institution: string, items: string[] }) => (
    <div className="p-4 bg-muted/50 rounded-lg">
        <h3 className="font-semibold text-primary">{title}</h3>
        <p className="text-xs text-muted-foreground mb-3">{institution}</p>
        <ul className="space-y-1.5">
            {items.map((item, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                    <BookCheck className="h-4 w-4 mt-0.5 text-primary/80 flex-shrink-0" />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    </div>
);

const DocumentationCard = ({ icon: Icon, title, description, features }: { icon: LucideIcon; title: string; description: string; features: string[] }) => (
    <Card className="hover:shadow-lg transition-shadow duration-300 flex flex-col">
        <CardHeader className="flex flex-row items-start gap-3 space-y-0">
            <div className="p-2 bg-primary/10 rounded-md">
                <Icon className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
                <CardTitle className="font-headline text-lg">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </div>
        </CardHeader>
        <CardContent className="flex-1">
            <ul className="space-y-2">
                {features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                        <span className="text-primary font-bold mt-0.5">&bull;</span>
                        <span className="text-muted-foreground">{feature}</span>
                    </li>
                ))}
            </ul>
        </CardContent>
    </Card>
);

export default function HelpPage() {
  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title="Help & Documentation"
        description="Comprehensive guide to using OncoPrecisionAI."
        icon={LifeBuoy}
      />

      <Tabs defaultValue="documentation" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto">
          <TabsTrigger value="documentation">Documentation</TabsTrigger>
          <TabsTrigger value="guidelines">Clinical Guidelines</TabsTrigger>
          <TabsTrigger value="privacy">Data Privacy</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
        </TabsList>

        <TabsContent value="documentation" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {documentationItems.map((item) => (
                    <DocumentationCard key={item.title} {...item} />
                ))}
            </div>
        </TabsContent>

        <TabsContent value="guidelines" className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BookCheck /> Clinical Guidelines Coverage</CardTitle>
                    <CardDescription>
                        The AI assistant's knowledge base includes information from the following major clinical guidelines.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <GuidelineCategory 
                        title="NCCN Guidelines"
                        institution="National Comprehensive Cancer Network"
                        items={[
                            "Breast Cancer Treatment Guidelines",
                            "Genetic/Familial High-Risk Assessment",
                            "Survivorship Guidelines",
                            "Supportive Care Guidelines",
                        ]}
                    />
                    <GuidelineCategory 
                        title="ESMO Guidelines"
                        institution="European Society for Medical Oncology"
                        items={[
                            "Early Breast Cancer Guidelines",
                            "Advanced Breast Cancer Guidelines",
                            "Biomarker Testing Recommendations",
                            "Cardio-Oncology Guidelines",
                        ]}
                    />
                    <GuidelineCategory 
                        title="International Guidelines"
                        institution="Global Oncology Standards"
                        items={[
                            "WHO Classification Updates",
                            "ASCO Clinical Practice Guidelines",
                            "St. Gallen Consensus",
                            "AJCC Staging Guidelines",
                        ]}
                    />
                    <GuidelineCategory 
                        title="Specialized Topics"
                        institution="Focused Clinical Areas"
                        items={[
                            "Precision Medicine Approaches",
                            "Immunotherapy Guidelines",
                            "Fertility Preservation",
                            "Geriatric Oncology",
                        ]}
                    />
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="privacy" className="mt-6">
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><ShieldCheck /> Data Privacy & Security</CardTitle>
                    <CardDescription>
                        Our commitment to protecting your data.
                    </CardDescription>
                </CardHeader>
                <CardContent className="prose prose-sm dark:prose-invert max-w-none">
                    <h3>How is my data handled? Is it secure?</h3>
                    <p>
                        Data privacy is a core principle of this application. All data, including uploaded files and patient information, is processed and stored <strong>directly in your web browser's secure local storage</strong>. No patient data is sent to or stored on any external server. This design ensures you maintain full control over your data and aligns with privacy best practices.
                    </p>
                    <h3>Is this application HIPAA compliant?</h3>
                    <p>
                        Because no Protected Health Information (PHI) is transmitted from your computer to an external server, the application operates in a way that minimizes many HIPAA compliance concerns. You are the sole controller of the data, which remains on your local machine. However, it is your responsibility to ensure your own computer and network are secure to maintain HIPAA compliance for any PHI you work with.
                    </p>
                    <h3>What happens when I close my browser tab?</h3>
                    <p>
                        All data you have uploaded or generated (patient records, custom guidelines, knowledge base documents) will persist in your browser's local storage. When you reopen the application in the same browser on the same computer, your data will be available. To clear your data, you must either delete the records within the application or clear your browser's site data for this application.
                    </p>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="faq" className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><HelpCircle /> Frequently Asked Questions</CardTitle>
                    <CardDescription>
                        Get quick answers to the most common questions.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                        {faqs.map((faq, index) => (
                        <AccordionItem value={`item-${index}`} key={index}>
                            <AccordionTrigger className="text-left font-semibold">{faq.question}</AccordionTrigger>
                            <AccordionContent className="text-muted-foreground">
                            {faq.answer}
                            </AccordionContent>
                        </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
