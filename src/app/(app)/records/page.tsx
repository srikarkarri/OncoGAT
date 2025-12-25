import { PageHeader } from "@/components/PageHeader";
import { PatientRecordsTable } from "@/components/records/PatientRecordsTable";
import { Database } from "lucide-react";

export default function RecordsPage() {
  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader 
        title="Patient Records"
        description="View and manage patient data records."
        icon={Database}
      />
      <PatientRecordsTable />
    </div>
  );
}
