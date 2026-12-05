import { getToken } from "@/lib/auth";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001";

/**
 * AI-02 Member Services API adapter.
 *
 * These paths and DTOs are the AI-02 integration contract for the first
 * backend slice. Shared authentication remains owned by AI-01; the portal
 * obtains the bearer token from the existing session helper.
 */
export type ServiceAccessClassification =
  | "PUBLIC"
  | "ACCOUNT_SUPPORT"
  | "LIMITED_FORMER_MEMBER"
  | "CURRENT_MEMBER"
  | "STAFF_ONLY";

export type MemberServiceCatalogueItem = {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  accessClassification: ServiceAccessClassification;
  available: boolean;
  eligibilityCode?: string | null;
  nextStep?: string | null;
};

export type MemberServiceRequestStatus =
  | "SUBMITTED"
  | "RECEIVED"
  | "IN_REVIEW"
  | "IN_PROGRESS"
  | "WAITING_FOR_MEMBER"
  | "WAITING_FOR_EXTERNAL_PARTY"
  | "RESOLVED"
  | "REJECTED"
  | "WITHDRAWN"
  | "CLOSED";

export type MemberServiceRequest = {
  id: string;
  reference: string;
  serviceCode: string;
  serviceTitle: string;
  subject: string;
  description: string;
  status: MemberServiceRequestStatus;
  submittedAt: string;
  updatedAt: string;
  latestMemberVisibleResponse?: string | null;
};

export type CreateMemberServiceRequest = {
  serviceCode: string;
  subject: string;
  description: string;
  idempotencyKey: string;
};

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Sign in again to continue.");
  }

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
    const message =
      payload?.message ??
      payload?.error ??
      `Member Services request failed (${response.status}).`;
    throw new Error(
      Array.isArray(message) ? message.join(", ") : String(message),
    );
  }

  return payload as T;
}

export function getMemberServicesCatalogue() {
  return request<MemberServiceCatalogueItem[]>(
    "/member-services/catalogue",
  );
}

export function getMyMemberServiceRequests() {
  return request<MemberServiceRequest[]>(
    "/member-services/requests/me",
  );
}

export function createMemberServiceRequest(
  input: CreateMemberServiceRequest,
) {
  const { idempotencyKey, ...body } = input;

  return request<MemberServiceRequest>(
    "/member-services/requests",
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(body),
    },
  );
}

export function getMyMemberServiceRequest(id: string) {
  return request<MemberServiceRequest>(
    `/member-services/requests/me/${encodeURIComponent(id)}`,
  );
}

export type StaffMemberServiceRequest = MemberServiceRequest & {
  member?: {
    id: string;
    memberNumber?: string | null;
    category?: string;
  };
};

export function getMemberServiceStaffQueue() {
  return request<StaffMemberServiceRequest[]>("/member-services/requests");
}

export function updateMemberServiceRequestStatus(
  id: string,
  input: {
    status: MemberServiceRequestStatus;
    memberVisibleResponse?: string;
  },
) {
  return request<MemberServiceRequest>(
    `/member-services/requests/${encodeURIComponent(id)}/status`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export type CreateMemberServiceDefinition = {
  code: string;
  title: string;
  description: string;
  category: string;
  accessClassification: ServiceAccessClassification;
  enabled?: boolean;
  sortOrder?: number;
};

export function createMemberServiceDefinition(input: CreateMemberServiceDefinition) {
  return request<MemberServiceCatalogueItem>("/member-services/catalogue", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
