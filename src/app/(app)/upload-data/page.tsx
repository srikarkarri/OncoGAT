import { PageHeader } from "@/components/PageHeader";
import { FileUploadForm } from "@/components/upload/FileUploadForm";
import { FileUp } from "lucide-react";

export default function UploadDataPage() {
  return (
    <div className="space-y-6 md:space-y-8">
      <PageHeader 
        title="Upload Patient Data"
        description="Submit omics and clinical data files to initiate analysis."
        icon={FileUp}
      />
      <FileUploadForm />
    </div>
  );
}
