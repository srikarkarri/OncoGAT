
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormReturn } from "react-hook-form";
import * as z from "zod";
import React, { useState, useCallback } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { useRouter } from "next/navigation";
import { patientRecords } from "@/lib/mock-data";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { UploadCloud, FileText, XCircle, CheckCircle, Dna } from "lucide-react";
import { type PatientRecord } from "@/lib/mock-data";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const ALLOWED_FILE_TYPES = {
  'text/csv': ['.csv'],
  'text/tab-separated-values': ['.tsv'],
  'application/pdf': ['.pdf'],
  'application/vnd.ms-excel': ['.csv'],
  'text/plain': ['.txt', '.vcf', '.bed', '.seg'],
};

const fileSchema = z.custom<File>((val) => val instanceof File, "Please select a file")
  .refine((file) => file.size <= MAX_FILE_SIZE, `File size should be less than 100MB.`)
  .refine(
    (file) => Object.keys(ALLOWED_FILE_TYPES).includes(file.type) || Object.values(ALLOWED_FILE_TYPES).flat().some(type => file.name.toLowerCase().endsWith(type)),
    "Invalid file type."
  ).optional();

const formSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required."),
  clinicalFile: fileSchema,
  mutationsFile: fileSchema,
  expressionFile: fileSchema,
  cnaFile: fileSchema,
  methylationFile: fileSchema,
  genePanelFile: fileSchema,
}).refine(data => 
    data.clinicalFile || data.mutationsFile || data.expressionFile || data.cnaFile || data.methylationFile || data.genePanelFile, {
  message: "At least one data file must be uploaded.",
  path: ["patientId"], // Show general error under patientId
});

type FormValues = z.infer<typeof formSchema>;
type FileField = keyof Omit<FormValues, 'patientId'>;

// Reusable File Dropzone Component
interface FileDropzoneProps {
    form: UseFormReturn<FormValues>;
    name: FileField;
    label: string;
}

const FileDropzone: React.FC<FileDropzoneProps> = ({ form, name, label }) => {
    const { toast } = useToast();
    const [fileName, setFileName] = useState<string | null>(null);

    const onDrop = useCallback((acceptedFiles: File[], fileRejections: FileRejection[]) => {
        if (fileRejections.length > 0) {
            toast({
                variant: 'destructive',
                title: "File Upload Error",
                description: fileRejections[0].errors[0].message
            });
            return;
        }

        if (acceptedFiles.length > 0) {
            const file = acceptedFiles[0];
            form.setValue(name, file, { shouldValidate: true });
            setFileName(file.name);
            toast({ title: "File Added", description: `${file.name} for ${label}` });
        }
    }, [form, name, label, toast]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        multiple: false,
        accept: ALLOWED_FILE_TYPES
    });
    
    const removeFile = (e: React.MouseEvent) => {
        e.stopPropagation();
        form.setValue(name, undefined, { shouldValidate: true });
        setFileName(null);
    }

    return (
        <Card className={`p-3 transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'bg-background'}`} {...getRootProps()}>
            <input {...getInputProps()} />
            <div className="flex items-center gap-3">
                <div className={`flex-shrink-0 grid place-content-center w-12 h-12 rounded-lg ${fileName ? 'bg-green-100' : 'bg-muted'}`}>
                    {fileName ? <CheckCircle className="h-6 w-6 text-green-600" /> : <Dna className="h-6 w-6 text-muted-foreground" />}
                </div>
                <div className="flex-1 overflow-hidden">
                    <p className="font-semibold text-sm">{label}</p>
                    {fileName ? (
                        <div className="flex items-center gap-1">
                            <p className="text-xs text-muted-foreground truncate" title={fileName}>{fileName}</p>
                            <button type="button" onClick={removeFile} className="flex-shrink-0">
                                <XCircle className="h-3.5 w-3.5 text-destructive hover:text-destructive/80"/>
                            </button>
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground">{isDragActive ? 'Drop file here...' : 'Click or drag to upload'}</p>
                    )}
                </div>
            </div>
        </Card>
    );
}

export function FileUploadForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientId: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setIsUploading(true);
    
    const fileEntries = (Object.keys(values) as FileField[])
      .filter(key => values[key] instanceof File)
      .map(key => {
        const file = values[key] as File;
        const keyToType: Record<string, PatientRecord['files'][0]['type']> = {
          'clinicalFile': 'Clinical',
          'mutationsFile': 'Mutations',
          'expressionFile': 'Expression',
          'cnaFile': 'CNA',
          'methylationFile': 'Methylation',
          'genePanelFile': 'Gene Panel'
        };
        return {
          name: file.name,
          type: keyToType[key] || 'Omics',
          size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        };
      });
      
    const extractedData: PatientRecord['extractedData'] = {};
    if (values.clinicalFile) {
        extractedData['Clinical Data'] = {
            "Tumor Size (cm)": "2.1",
            "Lymph Node Status": "Negative (0/12)",
            "Histologic Grade": "2",
            "ER Status": "Positive",
            "PR Status": "Positive",
            "HER2 Status": "Negative",
            "Stage": "IIA",
            "Metastasis Site": "N/A",
        };
    }
    if (values.mutationsFile) {
        extractedData['Genomic Mutations'] = {
            "TP53": "p.R248Q (VAF: 15.2%)",
            "PIK3CA": "p.E545K (VAF: 45.1%)",
            "GATA3": "p.L383fs (VAF: 8.9%)",
            "CDH1": "p.A592T (VAF: 22.0%)",
            "MAP3K1": "p.E213K (VAF: 12.5%)",
        };
    }
    if (values.expressionFile) {
        extractedData['Gene Expression (Log2 TPM)'] = {
            "ESR1": "10.5",
            "PGR": "8.2",
            "ERBB2": "1.5",
            "MKI67": "25.1",
            "FOXC1": "4.1",
            "BCL2": "9.8",
        };
    }
    if (values.cnaFile) {
        extractedData['Copy Number Alterations'] = {
            "MYC Amplification": "Yes (8 copies)",
            "CCND1 Amplification": "No",
            "PTEN Loss": "Yes (Heterozygous)",
            "RB1 Loss": "No",
        };
    }
    if (values.methylationFile) {
        extractedData['Promoter Methylation'] = {
            "BRCA1": "Unmethylated",
            "RASSF1": "Methylated",
            "GSTP1": "Methylated",
        };
    }
    if (values.genePanelFile) {
        extractedData['Gene Panel Findings'] = {
            "Panel Used": "OncoPanel v3",
            "Tumor Mutational Burden": "5.5 muts/Mb",
            "Microsatellite Instability": "Stable (MSS)",
        };
    }


    const newRecord: PatientRecord = {
      patientId: values.patientId,
      age: Math.floor(Math.random() * (80 - 40 + 1)) + 40,
      gender: 'Female',
      analysisStatus: "Pending",
      uploadDate: new Date().toISOString().split('T')[0],
      files: fileEntries,
      extractedData,
    };
    
    // Using localStorage
    try {
        const existingRecordsRaw = localStorage.getItem("patientRecords");
        const existingRecords: PatientRecord[] = existingRecordsRaw ? JSON.parse(existingRecordsRaw) : patientRecords;
        
        if (existingRecords.find(r => r.patientId === newRecord.patientId)) {
            toast({
                variant: "destructive",
                title: "Duplicate Patient ID",
                description: `A record for Patient ID ${newRecord.patientId} already exists.`,
            });
            setIsUploading(false);
            return;
        }

        const updatedRecords = [...existingRecords, newRecord];
        localStorage.setItem("patientRecords", JSON.stringify(updatedRecords));

        toast({
            title: "Record Created",
            description: `New record for Patient ID ${values.patientId} has been saved.`,
            action: <CheckCircle className="text-green-500" />,
        });
        
        router.push('/records');

    } catch (e) {
      console.error("Could not save to localStorage", e);
      toast({
        variant: "destructive",
        title: "Could not save record",
        description: "There was an issue saving the new record.",
      });
    } finally {
        setIsUploading(false);
    }
  }
  
  const fileFields: { name: FileField, label: string }[] = [
      { name: 'clinicalFile', label: 'Clinical Data' },
      { name: 'mutationsFile', label: 'Mutations' },
      { name: 'expressionFile', label: 'Expression' },
      { name: 'cnaFile', label: 'CNA' },
      { name: 'methylationFile', label: 'Methylation' },
      { name: 'genePanelFile', label: 'Gene Panel' },
  ];

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl font-headline flex items-center gap-2">
          <UploadCloud className="h-7 w-7 text-primary" /> Secure Data Upload
        </CardTitle>
        <CardDescription>
          Create a new patient record by providing an ID and uploading one or more data files.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="patientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base">Patient Identifier</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter unique patient ID (e.g., P001)" {...field} />
                  </FormControl>
                  <FormDescription>
                    This ID will be used to track the analysis results for this patient.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
                <FormLabel className="text-base">Patient Data Files</FormLabel>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {fileFields.map(({name, label}) => (
                        <FileDropzone key={name} form={form} name={name} label={label} />
                    ))}
                </div>
                 <FormMessage>
                    {form.formState.errors.patientId?.message?.includes("At least one data file") && form.formState.errors.patientId.message}
                </FormMessage>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isUploading || !form.formState.isValid}>
              {isUploading ? "Submitting..." : "Create Patient Record"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
