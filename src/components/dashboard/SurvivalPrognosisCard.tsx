"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp } from 'lucide-react';
import { useState, useEffect } from 'react';

interface PrognosisData {
  label: string;
  value: number;
  target: number;
  unit: string;
}

const initialPrognosisData: PrognosisData[] = [
  { label: "1-Year Survival", value: 0, target: 95, unit: "%" },
  { label: "5-Year Survival", value: 0, target: 78, unit: "%" },
  { label: "10-Year Survival", value: 0, target: 60, unit: "%" },
];

export function SurvivalPrognosisCard() {
  const [prognosisData, setPrognosisData] = useState<PrognosisData[]>(initialPrognosisData);

  useEffect(() => {
    const timers = prognosisData.map((_, index) => 
      setTimeout(() => {
        setPrognosisData(prevData => 
          prevData.map((item, i) => i === index ? { ...item, value: item.target } : item)
        );
      }, (index + 1) * 300) // Stagger animation
    );
    return () => timers.forEach(clearTimeout);
  }, []); // Empty dependency array ensures this runs once on mount

  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
         <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-md">
                <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <div>
                <CardTitle className="font-headline text-xl">Survival Prognosis</CardTitle>
                <CardDescription>Predicted patient survival rates over time.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 pt-2">
        {prognosisData.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex justify-between items-baseline">
              <p className="text-sm font-medium text-foreground">{item.label}</p>
              <p className="text-lg font-semibold text-primary">
                {item.value}{item.unit}
              </p>
            </div>
            <Progress value={item.value} aria-label={`${item.label}: ${item.value}%`} className="h-3 [&>div]:bg-gradient-to-r [&>div]:from-primary/70 [&>div]:to-primary" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
