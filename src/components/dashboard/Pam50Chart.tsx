
"use client"

import { PieChart as RechartsPieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart as PieChartIcon } from 'lucide-react';

// Data representing predicted subtype probabilities for a single patient
const data = [
  { name: 'Luminal A', value: 75, color: 'hsl(var(--chart-1))' }, // e.g., 75% probability
  { name: 'Luminal B', value: 15, color: 'hsl(var(--chart-2))' }, // e.g., 15% probability
  { name: 'HER2-enriched', value: 5, color: 'hsl(var(--chart-3))' },// e.g., 5% probability
  { name: 'Basal-like', value: 3, color: 'hsl(var(--chart-4))' },  // e.g., 3% probability
  { name: 'Normal-like', value: 2, color: 'hsl(var(--chart-5))' }, // e.g., 2% probability
];

// Custom Tooltip for Recharts
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background/80 backdrop-blur-sm p-2 border border-border rounded-md shadow-lg">
        <p className="font-medium text-foreground">{`${payload[0].name}`}</p>
        <p className="text-sm text-muted-foreground">{`Probability: ${payload[0].value}%`}</p>
      </div>
    );
  }
  return null;
};

export function Pam50Chart() {
  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-primary/10 rounded-md">
            <PieChartIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <CardTitle className="font-headline text-xl">PAM50 Subtype Prediction</CardTitle>
            <CardDescription>Predicted PAM50 subtype probabilities for this patient.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <RechartsPieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                nameKey="name"
                animationDuration={800}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} className="focus:outline-none focus:ring-2 focus:ring-ring" />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.5 }} />
              <Legend 
                formatter={(value, entry) => `${value} (${entry.payload?.value}%)`}
                wrapperStyle={{ fontSize: '0.875rem', paddingTop: '1rem' }} 
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

