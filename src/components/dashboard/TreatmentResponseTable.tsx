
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
import { ListChecks, TestTube2 } from 'lucide-react';

interface TreatmentResponse {
  treatment: string;
  predictedResponse: "Effective" | "Moderately Effective" | "Ineffective" | "Not Indicated";
  confidence: number;
  evidence?: string;
  drugSensitivity?: {
    drug: string;
    ic50: string;
  }[];
}

interface TreatmentResponseTableProps {
    responseData: TreatmentResponse[];
}

const getBadgeVariant = (response: TreatmentResponse["predictedResponse"]): "default" | "secondary" | "destructive" | "outline" => {
  switch (response) {
    case "Effective":
      return "default"; // Primary color for positive
    case "Moderately Effective":
      return "secondary"; // Secondary for moderate
    case "Ineffective":
      return "destructive"; // Destructive for negative
    case "Not Indicated":
      return "outline"; // Outline for neutral/not applicable
    default:
      return "outline";
  }
};

export function TreatmentResponseTable({ responseData }: TreatmentResponseTableProps) {
  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-md">
                <ListChecks className="h-6 w-6 text-primary" />
            </div>
            <div>
                <CardTitle className="font-headline text-xl">Treatment Response & Drug Sensitivity</CardTitle>
                <CardDescription>Predicted effectiveness of various treatments and specific drug sensitivities.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold">Treatment</TableHead>
              <TableHead className="font-semibold">Predicted Response</TableHead>
              <TableHead className="text-right font-semibold hidden sm:table-cell">Confidence</TableHead>
              <TableHead className="font-semibold hidden md:table-cell">Supporting Factors</TableHead>
              <TableHead className="font-semibold hidden lg:table-cell">Drug Sensitivity (IC50)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {responseData.map((response) => (
              <TableRow key={response.treatment} className="hover:bg-muted/50 transition-colors">
                <TableCell className="font-medium">{response.treatment}</TableCell>
                <TableCell>
                  <Badge variant={getBadgeVariant(response.predictedResponse)} className="text-xs">
                    {response.predictedResponse}
                  </Badge>
                </TableCell>
                <TableCell className="text-right hidden sm:table-cell">{(response.confidence * 100).toFixed(0)}%</TableCell>
                <TableCell className="text-sm text-muted-foreground hidden md:table-cell">{response.evidence || "N/A"}</TableCell>
                <TableCell className="text-sm text-muted-foreground hidden lg:table-cell">
                    {response.drugSensitivity && response.drugSensitivity.length > 0 ? (
                        <div className="flex flex-col gap-1">
                            {response.drugSensitivity.map(drug => (
                                <div key={drug.drug} className="flex items-center gap-2">
                                    <TestTube2 className="h-4 w-4 text-primary/70"/>
                                    <span>{drug.drug}: <strong>{drug.ic50}</strong></span>
                                </div>
                            ))}
                        </div>
                    ) : "N/A"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
