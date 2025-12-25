
"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, TestTube, ChevronsRight, Loader2, FileSearch, Search, DatabaseBackup } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { patientRecords, type PatientRecord, type AnalysisResult } from "@/lib/mock-data";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const getStatusBadgeVariant = (status: PatientRecord["analysisStatus"]): "default" | "secondary" | "outline" => {
  switch (status) {
    case "Completed":
      return "default";
    case "In Progress":
      return "secondary";
    case "Pending":
      return "outline";
    default:
      return "outline";
  }
};

export function PatientRecordsTable() {
  const router = useRouter();
  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    try {
        const storedRecords = localStorage.getItem("patientRecords");
        if (storedRecords) {
            setRecords(JSON.parse(storedRecords));
        } else {
            // Seed localStorage if it's empty
            localStorage.setItem("patientRecords", JSON.stringify(patientRecords));
            setRecords(patientRecords);
        }
    } catch (error) {
        console.error("Failed to parse records from localStorage", error);
        setRecords(patientRecords); // Fallback to mock data
    }
    setIsLoading(false);
  }, []);

  const filteredRecords = useMemo(() => {
    return records
      .filter(record => 
        record.patientId.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .filter(record => 
        statusFilter === 'All' || record.analysisStatus === statusFilter
      );
  }, [records, searchTerm, statusFilter]);

  const updateRecord = (patientId: string, updates: Partial<PatientRecord>) => {
    const updatedRecords = records.map(rec => 
        rec.patientId === patientId ? { ...rec, ...updates } : rec
    );
    setRecords(updatedRecords);
    localStorage.setItem("patientRecords", JSON.stringify(updatedRecords));
    return updatedRecords;
  };

  const handleRunAnalysis = async (patientId: string) => {
    setAnalyzingId(patientId);

    // Stage 1: Set to "In Progress"
    updateRecord(patientId, { analysisStatus: "In Progress" });
    toast({
      title: "Analysis Started",
      description: `[1/3] Processing files for patient ${patientId}.`,
    });

    // Stage 2: Simulate data extraction
    await new Promise(resolve => setTimeout(resolve, 1500));
    toast({
      title: "Analysis In Progress",
      description: `[2/3] Running prediction models...`,
    });
    
    // Stage 3: Simulate model running
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Stage 4: Generate a slightly randomized result and complete
    const riskLevels: AnalysisResult['riskStratification'][] = ["Low", "Intermediate", "High"];
    const randomRisk = riskLevels[Math.floor(Math.random() * riskLevels.length)];
    
    const mockResult: AnalysisResult = {
      diagnosis: "Invasive Ductal Carcinoma, Stage IIB",
      prognosis: "Guarded, 80% 5-year survival.",
      riskStratification: randomRisk,
      treatmentResponse: [
        { treatment: "Chemotherapy (AC-T)", predictedResponse: "Effective", confidence: 0.88, evidence: "High tumor grade, BRCA2 mutation", drugSensitivity: [{drug: "Doxorubicin", ic50: "0.45uM"}, {drug: "Paclitaxel", ic50: "0.9uM"}] },
        { treatment: "Hormone Therapy (Letrozole)", predictedResponse: "Ineffective", confidence: 0.95, evidence: "ER/PR negative" },
        { treatment: "Targeted Therapy (PARP Inhibitor)", predictedResponse: "Moderately Effective", confidence: 0.75, evidence: "BRCA2 mutation" }
      ],
      targetedGenes: ["BRCA2", "TP53", "PIK3CA"],
    };

    updateRecord(patientId, {
      analysisStatus: "Completed",
      analysisResult: mockResult,
    });
    
    toast({
      title: "Analysis Complete",
      description: `[3/3] Analysis for patient ${patientId} is complete.`,
    });

    setAnalyzingId(null);
  };

  const handleViewAnalysis = (record: PatientRecord) => {
    if (record.analysisResult) {
      router.push('/dashboard');
    } else {
      toast({
        variant: "destructive",
        title: "No Analysis Data",
        description: "Analysis has not been run or completed for this patient.",
      });
    }
  };

  const canRunAnalysis = (record: PatientRecord) => {
      return record.analysisStatus === 'Pending' && record.files.length > 0;
  }

  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
        <CardTitle>All Records</CardTitle>
        <CardDescription>A list of all patient records in the system. Run analysis on pending records.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-center gap-2 mb-4">
          <div className="relative w-full flex-grow">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by Patient ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 w-full"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Statuses</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-md border">
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="font-semibold">Patient ID</TableHead>
                <TableHead className="font-semibold">Files</TableHead>
                <TableHead className="font-semibold">Analysis Status</TableHead>
                <TableHead className="font-semibold hidden md:table-cell">Upload Date</TableHead>
                <TableHead>
                    <span className="sr-only">Actions</span>
                </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground"/>
                    </TableCell>
                  </TableRow>
                ) : filteredRecords.length > 0 ? (
                    filteredRecords.map((record) => (
                    <TableRow key={record.patientId} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium">{record.patientId}</TableCell>
                        <TableCell>
                            <Badge variant="secondary">{record.files.length}</Badge>
                        </TableCell>
                        <TableCell>
                        <Badge variant={getStatusBadgeVariant(record.analysisStatus)} className="flex items-center gap-1.5 w-fit">
                            {record.analysisStatus === "In Progress" && <Loader2 className="h-3 w-3 animate-spin"/>}
                            {record.analysisStatus}
                        </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{record.uploadDate}</TableCell>
                        <TableCell>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost" disabled={analyzingId === record.patientId}>
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                            </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => router.push(`/records/${record.patientId}`)}>
                                <FileSearch className="mr-2 h-4 w-4" />
                                View Details
                            </DropdownMenuItem>
                            {record.analysisStatus === 'Completed' && (
                                <DropdownMenuItem onClick={() => handleViewAnalysis(record)}>
                                <ChevronsRight className="mr-2 h-4 w-4" />
                                View Analysis
                                </DropdownMenuItem>
                            )}
                            {canRunAnalysis(record) ? (
                                <DropdownMenuItem onClick={() => handleRunAnalysis(record.patientId)} disabled={analyzingId !== null}>
                                    <TestTube className="mr-2 h-4 w-4" />
                                    Run Analysis
                                </DropdownMenuItem>
                            ) : record.analysisStatus === 'Pending' && (
                                <DropdownMenuItem disabled>
                                    Missing Data
                                </DropdownMenuItem>
                            )}
                            {record.analysisStatus === 'In Progress' && (
                                <DropdownMenuItem disabled>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Analysis in progress...
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>Edit Record</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        </TableCell>
                    </TableRow>
                    ))
                ) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No records found.
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>
  );
}
