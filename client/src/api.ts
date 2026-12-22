import type { Correction, Filters, Mail, Team } from './types';

const API_URL = 'http://localhost:3000';

export function fetchMails(filters: Filters): Promise<Mail[]> {
  const query = new URLSearchParams();
  if (filters.priority) query.set('priority', filters.priority);
  if (filters.teamId) query.set('teamId', filters.teamId);
  if (filters.onlyNeedsReview) query.set('needsReview', 'true');
  return request<Mail[]>(`/mails?${query}`);
}

export function fetchTeams(): Promise<Team[]> {
  return request<Team[]>('/teams');
}

export function correctMail(id: string, correction: Correction): Promise<Mail> {
  return request<Mail>(`/mails/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(correction),
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return (await response.json()) as T;
}
