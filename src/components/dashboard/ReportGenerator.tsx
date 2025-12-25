"use client";

import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function ReportGenerator() {
  const { toast } = useToast();

  const handleDownloadReport = () => {
    // Placeholder for actual report generation and download logic
    console.log("Downloading report...");
    toast({
      title: "Report Generation Started",
      description: "Your report is being prepared and will download shortly.",
    });

    // Simulate download
    setTimeout(() => {
      const element = document.createElement("a");
      const file = new Blob(["This is a placeholder report for OncoPrecisionAI."], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = "OncoPrecisionAI_Report.txt";
      document.body.appendChild(element); // Required for this to work in FireFox
      element.click();
      document.body.removeChild(element);
      toast({
        title: "Report Downloaded",
        description: "The report has been successfully downloaded.",
      });
    }, 2000);
  };

  return (
    <Button onClick={handleDownloadReport} variant="outline">
      <Download className="mr-2 h-4 w-4" />
      Download Report
    </Button>
  );
}
