import { config } from 'dotenv';
config();

import '@/ai/flows/answer-clinical-question.ts';
import '@/ai/flows/explain-prediction.ts';
import '@/ai/flows/summarize-literature.ts';
import '@/ai/flows/diagnose-prognose-from-report.ts';
import '@/ai/flows/generate-report-explanation.ts';
import '@/ai/flows/recommend-adjuvant-therapy.ts';
