import { z } from 'zod';
import { classificationSchema, type Classifier, type ClassifierMail, type ClassifierTeam } from './classifier';
import { buildPrompt } from './prompt';

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        finishReason: z.string().optional(),
        content: z
          .object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })) })
          .optional(),
      }),
    )
    .optional(),
});

/** The service logs only the error name, so the name carries the code. It never includes mail content. */
class LlmError extends Error {
  constructor(code: string) {
    super(code);
    this.name = `LlmError ${code}`;
  }
}

/** Allows only the exact team names. Without this the model sometimes adds the description to the name. */
function buildAnswerSchema(teams: ClassifierTeam[]) {
  const teamName = z.enum(teams.map((team) => team.name));
  return z.toJSONSchema(classificationSchema.extend({ teamCandidates: z.array(teamName) }));
}

/** Calls Gemini. Timeout, retry and validation of the answer belong to the service. */
export class LlmClassifier implements Classifier {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async classify(mail: ClassifierMail, teams: ClassifierTeam[]): Promise<unknown> {
    const { instructions, content } = buildPrompt(mail, teams);
    const response = await fetch(`${API_URL}/${this.model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ role: 'user', parts: [{ text: content }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: buildAnswerSchema(teams),
        },
      }),
    });
    if (!response.ok) throw new LlmError(`HTTP ${response.status}`);

    // No candidate means that the provider blocked the mail.
    const candidate = responseSchema.parse(await response.json()).candidates?.[0];
    if (candidate?.finishReason !== 'STOP') throw new LlmError(candidate?.finishReason ?? 'BLOCKED');

    const parts = candidate.content?.parts ?? [];
    return JSON.parse(parts.map((part) => (part.thought ? '' : (part.text ?? ''))).join(''));
  }
}
