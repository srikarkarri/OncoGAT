
"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { PageHeader } from "@/components/PageHeader";
import { Pam50Chart } from "@/components/dashboard/Pam50Chart";
import { SurvivalPrognosisCard } from "@/components/dashboard/SurvivalPrognosisCard";
import { TreatmentResponseTable } from "@/components/dashboard/TreatmentResponseTable";
import { LayoutDashboard, Users, CheckCircle, Clock, BarChart2, ShieldCheck, ChevronLeft, Search, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { patientRecords, type PatientRecord } from '@/lib/mock-data';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

// --- Reusable Components for the Dashboard ---

const StatCard = ({ title, value, icon: Icon, isLoading }: { title: string, value: string | number, icon: React.ElementType, isLoading?: boolean }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
        {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : <div className="text-2xl font-bold">{value}</div>}
    </CardContent>
  </Card>
);

const getRiskBadgeVariant = (risk: 'Low' | 'Intermediate' | 'High') => {
    if (risk === "Low") return "default";
    if (risk === "Intermediate") return "secondary";
    return "destructive";
};

const RiskStratificationCard = ({ risk }: { risk: 'Low' | 'Intermediate' | 'High' }) => (
    <Card className={`shadow-lg`}>
      <CardHeader>
        <CardTitle className="font-headline text-xl flex items-center gap-2"><ShieldCheck/> Risk Stratification</CardTitle>
      </CardHeader>
      <CardContent>
        <Badge variant={getRiskBadgeVariant(risk)} className="text-lg px-4 py-1">{risk}</Badge>
        <p className="text-sm text-muted-foreground mt-2">
            The model predicts a <span className="lowercase font-semibold">{risk}</span> risk of recurrence.
        </p>
      </CardContent>
    </Card>
);

const AllPatientsDiagnosisChart = ({ records }: { records: PatientRecord[] }) => {
  const diagnosisDistribution = useMemo(() => {
    const counts = records
      .filter(r => r.analysisStatus === 'Completed' && r.analysisResult)
      .reduce((acc, record) => {
        const diagnosis = record.analysisResult!.diagnosis.split(',')[0].trim();
        acc[diagnosis] = (acc[diagnosis] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [records]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><BarChart2 /> Diagnosis Distribution</CardTitle>
        <CardDescription>Distribution of primary diagnoses across all analyzed patients.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={diagnosisDistribution} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-10} textAnchor="end" />
            <YAxis allowDecimals={false} />
            <Tooltip
              cursor={{ fill: 'hsl(var(--muted))' }}
              contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 'var(--radius)'
              }}
            />
            <Legend />
            <Bar dataKey="count" fill="hsl(var(--primary))" name="Patient Count" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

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

const PatientSelectorTable = ({ records, onSelectPatient, isLoading }: { records: PatientRecord[], onSelectPatient: (id: string) => void, isLoading: boolean }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredRecords = useMemo(() => {
    return records
      .filter(record => 
        record.patientId.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .filter(record => 
        statusFilter === 'All' || record.analysisStatus === statusFilter
      );
  }, [records, searchTerm, statusFilter]);

  return (
    <Card className="shadow-lg col-span-1 lg:col-span-2">
      <CardHeader>
        <CardTitle>Patient Cohort</CardTitle>
        <CardDescription>Search or filter patients and select one to view their analysis.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-center gap-2 mb-4">
          <div className="relative w-full sm:flex-grow">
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
                <TableHead>Patient ID</TableHead>
                <TableHead>Analysis Status</TableHead>
                <TableHead className="hidden md:table-cell">Upload Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground"/>
                    </TableCell>
                  </TableRow>
              ) : filteredRecords.length > 0 ? (
                filteredRecords.map(record => (
                  <TableRow key={record.patientId}>
                    <TableCell className="font-medium">{record.patientId}</TableCell>
                    <TableCell><Badge variant={getStatusBadgeVariant(record.analysisStatus)}>{record.analysisStatus}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell">{record.uploadDate}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectPatient(record.patientId)}
                        disabled={record.analysisStatus !== 'Completed'}
                      >
                        View Analysis
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No matching records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [allRecords, setAllRecords] = useState<PatientRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    try {
        const storedRecords = localStorage.getItem("patientRecords");
        if (storedRecords) {
            setAllRecords(JSON.parse(storedRecords));
        } else {
            localStorage.setItem("patientRecords", JSON.stringify(patientRecords));
            setAllRecords(patientRecords);
        }
    } catch (error) {
        console.error("Failed to parse records from localStorage", error);
        toast({
            variant: "destructive",
            title: "Data Error",
            description: "Could not load dashboard data.",
        });
        setAllRecords(patientRecords); // Fallback
    }
    setIsLoading(false);
  }, [toast]);

  const selectedPatient = useMemo(() => {
    return allRecords.find(p => p.patientId === selectedPatientId) ?? null;
  }, [selectedPatientId, allRecords]);

  const dashboardStats = useMemo(() => {
    const total = allRecords.length;
    const completed = allRecords.filter(r => r.analysisStatus === 'Completed').length;
    const pending = allRecords.filter(r => r.analysisStatus === 'Pending' || r.analysisStatus === 'In Progress').length;
    return { total, completed, pending };
  }, [allRecords]);

  // --- Single Patient View ---
  if (selectedPatient && selectedPatient.analysisResult) {
    const { analysisResult, uploadDate } = selectedPatient;
    return (
      <div className="space-y-6 md:space-y-8">
        <PageHeader
          title="Patient Analysis Dashboard"
          description={`Analysis for Patient ID: ${selectedPatient.patientId} (Data from: ${new Date(uploadDate).toLocaleDateString()})`}
          icon={LayoutDashboard}
          actions={
            <Button variant="outline" onClick={() => setSelectedPatientId(null)}>
              <ChevronLeft className="mr-2 h-4 w-4" /> Back to Overview
            </Button>
          }
        />
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
                <Pam50Chart />
            </div>
            <div className="lg:col-span-1 space-y-6">
                <SurvivalPrognosisCard />
                <RiskStratificationCard risk={analysisResult.riskStratification} />
            </div>
        </div>
        <div>
            <TreatmentResponseTable responseData={analysisResult.treatmentResponse} />
        </div>
      </div>
    );
  }

  // --- Consolidated View (Default) ---
  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader
        title="Dashboard Overview"
        description="Consolidated statistics and overview of all patient records."
        icon={LayoutDashboard}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard title="Total Patients" value={dashboardStats.total} icon={Users} isLoading={isLoading} />
        <StatCard title="Analyses Completed" value={dashboardStats.completed} icon={CheckCircle} isLoading={isLoading} />
        <StatCard title="Analyses Pending" value={dashboardStats.pending} icon={Clock} isLoading={isLoading} />
      </div>
      <div className="grid gap-6 grid-cols-1">
         <AllPatientsDiagnosisChart records={allRecords} />
         <PatientSelectorTable records={allRecords} onSelectPatient={setSelectedPatientId} isLoading={isLoading} />
      </div>
    </div>
  );
}
