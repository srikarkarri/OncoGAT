
"use client";

import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, NotebookPen, Save, AlertCircle, UploadCloud, FileText, XCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useDropzone, type FileRejection } from "react-dropzone";

const GUIDELINES_STORAGE_KEY = "mtbAssistantGuidelines";
const SOURCES_STORAGE_KEY = "mtbAssistantDataSources";
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file

interface StoredDocument {
  name: string;
  size: number;
  type: string;
  dataUri: string;
}

export default function GuidelinesPage() {
  const [guidelines, setGuidelines] = useState("");
  const [documents, setDocuments] = useState<StoredDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const savedGuidelines = localStorage.getItem(GUIDELINES_STORAGE_KEY);
      if (savedGuidelines) {
        setGuidelines(savedGuidelines);
      }
      const savedSources = localStorage.getItem(SOURCES_STORAGE_KEY);
      if (savedSources) {
        setDocuments(JSON.parse(savedSources));
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
      toast({
        variant: "destructive",
        title: "Load Error",
        description: "Could not load saved data.",
      });
    }
    setIsLoading(false);
  }, [toast]);

  const handleSaveGuidelines = () => {
    setIsSaving(true);
    try {
      localStorage.setItem(GUIDELINES_STORAGE_KEY, guidelines);
      toast({
        title: "Guidelines Saved",
        description: "The MTB Assistant will now use these updated guidelines.",
      });
    } catch (error) {
      console.error("Failed to save guidelines to localStorage", error);
      toast({
        variant: "destructive",
        title: "Save Error",
        description: "Could not save the new guidelines.",
      });
    } finally {
      setTimeout(() => setIsSaving(false), 500); // Simulate saving time
    }
  };

  const saveDocuments = (updatedDocs: StoredDocument[]) => {
    try {
      localStorage.setItem(SOURCES_STORAGE_KEY, JSON.stringify(updatedDocs));
      setDocuments(updatedDocs);
    } catch (error: any) {
        let description = "Could not save the new documents.";
        if (error.name === 'QuotaExceededError') {
            description = "Could not save. Browser storage limit exceeded. Please remove some documents and try again.";
        }
        console.error("Failed to save documents to localStorage", error);
        toast({
            variant: "destructive",
            title: "Save Error",
            description,
        });
    }
  }

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: FileRejection[]) => {
    if (fileRejections.length > 0) {
        fileRejections.forEach(rejection => {
            toast({ variant: "destructive", title: "File Error", description: `${rejection.file.name}: ${rejection.errors[0].message}` });
        });
        return;
    }

    const filePromises = acceptedFiles.map(file => {
        return new Promise<StoredDocument>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({
                name: file.name,
                size: file.size,
                type: file.type,
                dataUri: reader.result as string
            });
            reader.onerror = (error) => {
                console.error("FileReader error:", error);
                reject(new Error(`Could not read file ${file.name}`));
            };
            reader.readAsDataURL(file);
        });
    });

    Promise.all(filePromises).then((newDocs) => {
        const updatedDocs = [...documents, ...newDocs];
        saveDocuments(updatedDocs);
        toast({
          title: "Documents Added",
          description: `${newDocs.length} new document(s) have been saved to the browser's local knowledge base.`,
        });
    }).catch(error => {
        toast({ variant: "destructive", title: "Upload Failed", description: error.message });
    });
  }, [documents, toast]);


  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    accept: { 
        'application/pdf': ['.pdf'],
        'image/png': ['.png'],
        'image/jpeg': ['.jpg', '.jpeg'],
    },
    maxSize: MAX_FILE_SIZE,
  });

  const handleRemoveDocument = (indexToRemove: number) => {
    const docName = documents[indexToRemove].name;
    const updatedDocs = documents.filter((_, index) => index !== indexToRemove);
    saveDocuments(updatedDocs);
    toast({
      title: "Document Removed",
      description: `${docName} has been removed from the local knowledge base.`,
    });
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title="AI Configuration"
        description="Define AI behavior and manage its local knowledge base."
        icon={NotebookPen}
      />

      <Card>
        <CardHeader>
          <CardTitle>AI Behavior Configuration</CardTitle>
          <CardDescription>
            Provide the AI with specific instructions (tone, required sources, output formats, etc.). This text is included with every request.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
           <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Example Principles</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-5 text-xs text-muted-foreground">
                    <li>Always prioritize NCCN and ESGO guidelines for treatment recommendations.</li>
                    <li>When citing literature, provide a direct link to the PubMed abstract.</li>
                    <li>The final output must always include the official disclaimer.</li>
                </ul>
              </AlertDescription>
            </Alert>
          {isLoading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Textarea
              value={guidelines}
              onChange={(e) => setGuidelines(e.target.value)}
              placeholder="Enter your custom guidelines for the AI assistant here..."
              className="min-h-[250px] text-sm font-mono"
            />
          )}
          <div className="flex justify-end">
            <Button onClick={handleSaveGuidelines} disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Guidelines
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Local Knowledge Base</CardTitle>
          <CardDescription>
            Upload reference documents (e.g., PDFs, images of diagrams or reports). The AI will use them as a knowledge source for all analyses.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
           <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Important Note on Storage</AlertTitle>
              <AlertDescription>
                Documents are stored in your browser's local storage. They persist on this device but won't be available on other computers. For a truly persistent, cloud-based solution, a backend with Firebase Cloud Storage would be required.
              </AlertDescription>
            </Alert>
          
          <div
            {...getRootProps()}
            className={`flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors
              ${isDragActive ? 'border-primary bg-primary/10' : 'border-border bg-muted/50'}`}
          >
            <input {...getInputProps()} />
            <UploadCloud className={`w-10 h-10 mb-2 ${isDragActive ? 'text-primary' : 'text-muted-foreground'}`} />
            <p className="font-semibold">{isDragActive ? "Drop the files here..." : "Drag & drop PDFs or images here, or click to browse"}</p>
            <p className="text-xs text-muted-foreground mt-1">Maximum 10MB per file. Up to browser storage limit.</p>
          </div>
          
          <div className="space-y-3 pt-4">
            <h3 className="text-lg font-medium">Stored Documents</h3>
            {isLoading ? (
                <div className="flex items-center justify-center h-24">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {documents.map((doc, index) => (
                         <Card key={index} className="p-2 flex items-center justify-between">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                              <div className="overflow-hidden">
                                <p className="text-sm font-medium truncate" title={doc.name}>{doc.name}</p>
                                <p className="text-xs text-muted-foreground">{doc.type} - {(doc.size / (1024*1024)).toFixed(2)} MB</p>
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => handleRemoveDocument(index)} aria-label={`Remove ${doc.name}`} className="flex-shrink-0 h-7 w-7">
                              <XCircle className="h-4 w-4 text-destructive" />
                            </Button>
                        </Card>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No local documents have been uploaded yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
