# Migration from Gemini Flash to OpenAI

This document outlines the changes made to migrate the OncoPrecisionMTBAssistant from Google Gemini Flash API to OpenAI API.

## Summary of Changes

The application has been successfully migrated from using Google's Gemini Flash API (via Genkit framework) to OpenAI's API. All functionality remains the same - only the underlying AI provider has changed.

## What Changed

### 1. Dependencies ([package.json](package.json))

**Removed:**
- `@genkit-ai/googleai` - Google AI plugin for Genkit
- `@genkit-ai/next` - Next.js integration for Genkit
- `genkit` - Genkit framework
- `genkit-cli` - Genkit CLI tools

**Added:**
- `openai` (v4.77.3) - Official OpenAI SDK

**Scripts Removed:**
- `genkit:dev` - No longer needed
- `genkit:watch` - No longer needed

### 2. AI Configuration ([src/ai/genkit.ts](src/ai/genkit.ts))

**Before:**
```typescript
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-2.0-flash',
});
```

**After:**
```typescript
import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const DEFAULT_MODEL = 'gpt-4o';
```

### 3. Environment Variables

**Before:**
- `GEMINI_API_KEY` or `GOOGLE_API_KEY`

**After:**
- `OPENAI_API_KEY`

### 4. AI Flow Files (All 6 files converted)

All AI flow files have been converted from Genkit's `definePrompt` and `defineFlow` pattern to direct OpenAI SDK usage with structured outputs:

1. [src/ai/flows/answer-clinical-question.ts](src/ai/flows/answer-clinical-question.ts)
2. [src/ai/flows/explain-prediction.ts](src/ai/flows/explain-prediction.ts)
3. [src/ai/flows/summarize-literature.ts](src/ai/flows/summarize-literature.ts)
4. [src/ai/flows/generate-report-explanation.ts](src/ai/flows/generate-report-explanation.ts)
5. [src/ai/flows/diagnose-prognose-from-report.ts](src/ai/flows/diagnose-prognose-from-report.ts)
6. [src/ai/flows/recommend-adjuvant-therapy.ts](src/ai/flows/recommend-adjuvant-therapy.ts)

**Key Changes:**
- Import `openai` and `DEFAULT_MODEL` instead of `ai` from genkit
- Import `z` from `zod` instead of `genkit`
- Import `zodResponseFormat` from `openai/helpers/zod`
- Use `openai.beta.chat.completions.parse()` with structured outputs
- Handle PDF documents via `image_url` content type (OpenAI supports PDF analysis)
- Maintain all Zod schemas and validation logic

### 5. Action Files (3 files updated)

Updated environment variable checks in:

1. [src/app/(app)/ai-assistant/actions.ts](src/app/(app)/ai-assistant/actions.ts)
2. [src/app/(app)/molecular-tumor-board-assistant/actions.ts](src/app/(app)/molecular-tumor-board-assistant/actions.ts)
3. [src/app/(app)/report-generator/actions.ts](src/app/(app)/report-generator/actions.ts)

**Change:** Updated API key checks from `GEMINI_API_KEY`/`GOOGLE_API_KEY` to `OPENAI_API_KEY`

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

This will install the OpenAI SDK and remove old Genkit dependencies.

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your OpenAI API key:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here

# Also configure Firebase (existing requirement)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
```

### 3. Get an OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key
5. Copy and paste it into your `.env.local` file

### 4. Run the Application

```bash
npm run dev
```

The application will start on `http://localhost:9002`

## Model Information

The application now uses **GPT-4o** as the default model, which provides:
- Similar or better performance compared to Gemini 2.0 Flash
- Support for vision/PDF analysis
- Structured outputs via Zod schemas
- Strong medical domain knowledge

## Cost Considerations

OpenAI pricing differs from Google's Gemini:
- GPT-4o: $2.50 per 1M input tokens, $10.00 per 1M output tokens
- Monitor usage at [platform.openai.com/usage](https://platform.openai.com/usage)
- Set spending limits in your OpenAI account settings

## Features Preserved

All application features remain identical:
- Clinical question answering
- Prediction explanations
- Literature summarization
- Report generation
- Diagnosis and prognosis from reports
- Adjuvant therapy recommendations
- PDF document analysis
- Custom guidelines support
- Mock data fallback (when no API key is configured)

## Technical Notes

### Structured Outputs

The migration uses OpenAI's structured outputs feature with Zod schemas, which provides:
- Type-safe responses
- Guaranteed schema compliance
- Better error handling
- Same validation as Genkit

### PDF Support

PDFs are passed to OpenAI via the `image_url` content type with data URIs, maintaining the same functionality as Gemini's media handling.

### Error Handling

All error handling has been preserved, including:
- API key validation
- Fallback to mock data
- Structured error responses
- Specific handling for model overload errors

## Testing

After migration, test the following features:

1. **AI Assistant**: Ask a clinical question
2. **Prediction Explanation**: Request explanation for patient analysis
3. **Literature Summary**: Generate literature summaries
4. **Report Generator**: Generate explanations for analysis reports
5. **Tumor Board Assistant**: Upload and analyze a patient report PDF
6. **Custom Guidelines**: Test with user-defined guidelines

## Rollback

If you need to rollback to Gemini Flash:

1. Checkout the previous commit before migration
2. Run `npm install` to restore Genkit dependencies
3. Update `.env.local` to use `GEMINI_API_KEY` instead of `OPENAI_API_KEY`

## Support

For issues or questions:
- OpenAI API Documentation: [platform.openai.com/docs](https://platform.openai.com/docs)
- OpenAI Support: [help.openai.com](https://help.openai.com)
