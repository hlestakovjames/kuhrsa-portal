import { getToken } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type SecretariatDirection = "INCOMING" | "OUTGOING";
export type SecretariatStatus = "REGISTERED" | "UNDER_REVIEW" | "ACTION_REQUIRED" | "CLOSED" | "ARCHIVED";

export type CorrespondenceActivity = {
  id: string;
  action: string;
  note?: string | null;
  fromStatus?: SecretariatStatus | null;
  toStatus?: SecretariatStatus | null;
  createdAt: string;
};

export type CorrespondenceRecord = {
  id: string;
  reference: string;
  direction: SecretariatDirection;
  subject: string;
  sender?: string | null;
  recipient?: string | null;
  receivedAt?: string | null;
  summary?: string | null;
  status: SecretariatStatus;
  createdAt: string;
  updatedAt: string;
  activities: CorrespondenceActivity[];
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  if (!token) throw new Error("Your session has expired. Sign in again to continue.");
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.message ?? payload?.error ?? `Secretariat request failed (${response.status}).`;
    throw new Error(Array.isArray(message) ? message.join(", ") : String(message));
  }
  return payload as T;
}

export function getCorrespondence(direction?: SecretariatDirection) {
  const query = direction ? `?direction=${direction}` : "";
  return request<CorrespondenceRecord[]>(`/secretariat/correspondence${query}`);
}

export function createCorrespondence(input: {
  direction: SecretariatDirection;
  subject: string;
  sender?: string;
  recipient?: string;
  receivedAt?: string;
  summary?: string;
}) {
  return request<CorrespondenceRecord>("/secretariat/correspondence", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateCorrespondenceStatus(
  id: string,
  input: { status: SecretariatStatus; note?: string },
) {
  return request<CorrespondenceRecord>(
    `/secretariat/correspondence/${encodeURIComponent(id)}/status`,
    { method: "POST", body: JSON.stringify(input) },
  );
}


export type SecretariatDraftStatus = "DRAFT" | "READY_FOR_REVIEW" | "RETURNED" | "ARCHIVED";
export type SecretariatDraftActivity = {
  id: string;
  action: string;
  note?: string | null;
  fromStatus?: SecretariatDraftStatus | null;
  toStatus?: SecretariatDraftStatus | null;
  createdAt: string;
};
export type LetterDraft = {
  id: string;
  reference: string;
  subject: string;
  recipient?: string | null;
  body: string;
  status: SecretariatDraftStatus;
  createdAt: string;
  updatedAt: string;
  activities: SecretariatDraftActivity[];
};
export type NoticeDraft = {
  id: string;
  reference: string;
  title: string;
  body: string;
  intendedAudience?: string | null;
  status: SecretariatDraftStatus;
  createdAt: string;
  updatedAt: string;
  activities: SecretariatDraftActivity[];
};

export function getLetterDrafts() {
  return request<LetterDraft[]>("/secretariat/letter-drafts");
}
export function createLetterDraft(input: { subject: string; recipient?: string; body: string }) {
  return request<LetterDraft>("/secretariat/letter-drafts", { method: "POST", body: JSON.stringify(input) });
}
export function updateLetterDraftStatus(id: string, input: { status: SecretariatDraftStatus; note?: string }) {
  return request<LetterDraft>(`/secretariat/letter-drafts/${encodeURIComponent(id)}/status`, { method: "POST", body: JSON.stringify(input) });
}
export function getNoticeDrafts() {
  return request<NoticeDraft[]>("/secretariat/notice-drafts");
}
export function createNoticeDraft(input: { title: string; body: string; intendedAudience?: string }) {
  return request<NoticeDraft>("/secretariat/notice-drafts", { method: "POST", body: JSON.stringify(input) });
}
export function updateNoticeDraftStatus(id: string, input: { status: SecretariatDraftStatus; note?: string }) {
  return request<NoticeDraft>(`/secretariat/notice-drafts/${encodeURIComponent(id)}/status`, { method: "POST", body: JSON.stringify(input) });
}

export function editLetterDraft(id: string, input: { subject?: string; recipient?: string; body?: string }) {
  return request<LetterDraft>(`/secretariat/letter-drafts/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
}
export function editNoticeDraft(id: string, input: { title?: string; body?: string; intendedAudience?: string }) {
  return request<NoticeDraft>(`/secretariat/notice-drafts/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
}


export type SecretariatDocument = {
  id: string;
  reference: string;
  title: string;
  documentType: string;
  description?: string | null;
  storageStatus: string;
  storageObjectId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export function getSecretariatDocuments() {
  return request<SecretariatDocument[]>("/secretariat/documents");
}

export function createSecretariatDocument(input: { title: string; documentType: string; description?: string }) {
  return request<SecretariatDocument>("/secretariat/documents", { method: "POST", body: JSON.stringify(input) });
}

export type SecretariatReport = {
  generatedAt: string;
  correspondence: { direction: SecretariatDirection; status: SecretariatStatus; count: number }[];
  letterDrafts: { status: SecretariatDraftStatus; count: number }[];
  noticeDrafts: { status: SecretariatDraftStatus; count: number }[];
  documents: { total: number; pendingStorageLink: number };
};

export function getSecretariatReports() {
  return request<SecretariatReport>("/secretariat/reports");
}
