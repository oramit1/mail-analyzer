import { z } from 'zod';

export const PRIORITIES = ['URGENT', 'NORMAL', 'LOW'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const classificationSchema = z.object({
  priority: z.enum(PRIORITIES),
  priorityUncertain: z.boolean(),
  hasInjury: z.boolean(),
  damageOngoing: z.boolean(),
  claimedAmountIls: z.number().nullable(),
  teamCandidates: z.array(z.string()),
  missingDetails: z.array(z.string()),
  summary: z.string(),
  reasoning: z.string(),
});
export type Classification = z.infer<typeof classificationSchema>;

export interface ClassifierMail {
  subject: string;
  body: string;
}

export interface ClassifierTeam {
  name: string;
  description: string;
}

export interface Classifier {
  /** Returns the raw answer. The service validates it, so a bad answer is retried like a failed call. */
  classify(mail: ClassifierMail, teams: ClassifierTeam[]): Promise<unknown>;
}

export const CLASSIFIER = Symbol('CLASSIFIER');
