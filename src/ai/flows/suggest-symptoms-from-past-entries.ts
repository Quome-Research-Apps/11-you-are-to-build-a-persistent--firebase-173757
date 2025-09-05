'use server';

/**
 * @fileOverview This file defines a Genkit flow for suggesting symptoms to the user
 *  based on their past diary entries.
 *
 * @function suggestSymptomsFromPastEntries - The main function to retrieve symptom suggestions.
 * @interface SuggestSymptomsFromPastEntriesInput - Defines the input schema for the function.
 * @interface SuggestSymptomsFromPastEntriesOutput - Defines the output schema for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestSymptomsFromPastEntriesInputSchema = z.object({
  pastEntries: z.array(
    z.object({
      date: z.string().describe('The date of the diary entry.'),
      symptoms: z.array(z.string()).describe('The symptoms experienced on that date.'),
    })
  ).describe('An array of past diary entries, each containing a date and a list of symptoms.'),
  currentSymptoms: z.array(z.string()).optional().describe('Symptoms already entered by the user.'),
});
export type SuggestSymptomsFromPastEntriesInput = z.infer<typeof SuggestSymptomsFromPastEntriesInputSchema>;

const SuggestSymptomsFromPastEntriesOutputSchema = z.object({
  suggestedSymptoms: z.array(z.string()).describe('An array of suggested symptoms based on past entries.'),
});
export type SuggestSymptomsFromPastEntriesOutput = z.infer<typeof SuggestSymptomsFromPastEntriesOutputSchema>;

export async function suggestSymptomsFromPastEntries(input: SuggestSymptomsFromPastEntriesInput): Promise<SuggestSymptomsFromPastEntriesOutput> {
  return suggestSymptomsFromPastEntriesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestSymptomsFromPastEntriesPrompt',
  input: {schema: SuggestSymptomsFromPastEntriesInputSchema},
  output: {schema: SuggestSymptomsFromPastEntriesOutputSchema},
  prompt: `You are a helpful assistant designed to suggest possible symptoms a user may be experiencing based on their past diary entries.

Here are the user's past diary entries:
{{#each pastEntries}}
  Date: {{date}}
  Symptoms: {{#each symptoms}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
{{/each}}

Based on these past entries, suggest symptoms the user might be experiencing today. Only suggest symptoms that make sense in the current context, do not suggest symptoms at random.
Do not suggest symptoms the user has already entered.

{{#if currentSymptoms}}
  The user has already entered the following symptoms: {{#each currentSymptoms}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
{{/if}}

Output an array of strings.`,
});

const suggestSymptomsFromPastEntriesFlow = ai.defineFlow(
  {
    name: 'suggestSymptomsFromPastEntriesFlow',
    inputSchema: SuggestSymptomsFromPastEntriesInputSchema,
    outputSchema: SuggestSymptomsFromPastEntriesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
