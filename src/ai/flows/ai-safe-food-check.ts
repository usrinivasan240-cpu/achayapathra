'use server';
/**
 * @fileOverview An AI flow to analyze a food image for identification and safety.
 *
 * Classifies whether the image actually shows food, assesses freshness
 * (fresh / slightly stale / spoiled) and reports a confidence score.
 *
 * - aiSafeFoodCheck - The main server action that runs the analysis.
 * - AiSafeFoodCheckInput - The Zod schema for the input (image data URI).
 * - AiSafeFoodCheckOutput - The Zod schema for the structured output.
 */

import {z} from 'genkit';
import {ai} from '../genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Define the input schema for the flow.
const AiSafeFoodCheckInputSchema = z.string();
export type AiSafeFoodCheckInput = z.infer<typeof AiSafeFoodCheckInputSchema>;

// Define the output schema.
const AiSafeFoodCheckOutputSchema = z.object({
  foodName: z.string(),
  isFood: z.boolean(),
  freshness: z.enum(['fresh', 'slightly_stale', 'spoiled', 'unknown']),
  isSafe: z.boolean(),
  confidence: z.number().min(0).max(100),
  reason: z.string(),
  description: z.string(),
});
export type AiSafeFoodCheckOutput = z.infer<typeof AiSafeFoodCheckOutputSchema>;

export async function aiSafeFoodCheck(
  photoDataUri: AiSafeFoodCheckInput
): Promise<AiSafeFoodCheckOutput> {
  return aiSafeFoodCheckFlow(photoDataUri);
}

const promptInputSchema = z.object({
  photoDataUri: AiSafeFoodCheckInputSchema,
});

const aiSafeFoodCheckPrompt = ai.definePrompt({
  name: 'aiSafeFoodCheckPrompt',
  model: googleAI.model('gemini-2.0-flash'), // Using the verified model
  input: {
    schema: promptInputSchema,
  },
  prompt: `Analyze the image provided as a potential food donation photo.

Step 1 - Is it food? Decide whether the image actually shows food or drink
(a meal, ingredients, packaged food, produce...). People, documents, random
objects or blank images are NOT food.

Step 2 - Freshness (only if it is food). Look for visible evidence:
  - fresh: normal color, no mold, crisp/clean appearance
  - slightly_stale: minor wilting, browning, dryness - still edible
  - spoiled: mold, heavy discoloration, rot, flies, slime, clearly unsafe
  - unknown: cannot tell from the image

isSafe must be true only when it is food AND freshness is fresh or slightly_stale.

Your response MUST be a single, valid JSON object with exactly these fields:
{
  "foodName": "string (or 'Not food' when isFood is false)",
  "isFood": boolean,
  "freshness": "fresh" | "slightly_stale" | "spoiled" | "unknown",
  "isSafe": boolean,
  "confidence": number between 0 and 100,
  "reason": "one sentence explaining the verdict",
  "description": "short description of what you see"
}

Image:
{{media url=photoDataUri}}`,
});

const aiSafeFoodCheckFlow = ai.defineFlow(
  {
    name: 'aiSafeFoodCheckFlow',
    inputSchema: AiSafeFoodCheckInputSchema,
    outputSchema: AiSafeFoodCheckOutputSchema,
  },
  async photoDataUri => {
    const response = await aiSafeFoodCheckPrompt({photoDataUri});
    const rawText = response.text;

    if (!rawText) {
      throw new Error('The model did not return a response.');
    }

    try {
      const firstBrace = rawText.indexOf('{');
      const lastBrace = rawText.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error('Invalid response format.');
      }
      
      const jsonString = rawText.substring(firstBrace, lastBrace + 1);
      const parsedOutput = JSON.parse(jsonString);
      return AiSafeFoodCheckOutputSchema.parse(parsedOutput);

    } catch (e: any) {
      console.error("Failed to parse model output:", rawText);
      throw new Error(`Analysis failed. Please try again.`);
    }
  }
);
