import {
  ActionResponse,
  AgentInvestigation,
  AnalystNote,
  AuditLog,
  FraudCase,
  GeminiInvestigationResponse,
  Transaction,
  TransactionTimeline,
  WorkflowRun,
} from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    let message = text || `Request failed: ${response.status}`;

    if (text) {
      try {
        const parsed = JSON.parse(text) as { detail?: string; hint?: string };
        message = [parsed.detail, parsed.hint].filter(Boolean).join(" ");
      } catch {
        message = text;
      }
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>("/health"),

  executeWorkflow: (
    transactionId: string,
    approvedBy = "demo_analyst",
    actions?: string[]
  ) =>
    request<WorkflowRun>("/workflow/execute", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
        actions,
      }),
    }),

  listWorkflowRuns: (size = 20) =>
    request<WorkflowRun[]>(`/workflow/runs?size=${size}`),

  getWorkflowRunsForTransaction: (transactionId: string) =>
    request<WorkflowRun[]>(`/workflow/runs/${transactionId}`),

  initSystem: () =>
    request<{ status: string; message: string }>("/setup/init", {
      method: "POST",
    }),

  resetSystem: () =>
    request<{ status: string; message: string }>("/setup/reset", {
      method: "POST",
    }),

  listTransactions: (size = 30) =>
    request<Transaction[]>(`/transactions?size=${size}`),

  getTransaction: (transactionId: string) =>
    request<Transaction>(`/transactions/${transactionId}`),

  simulateNormal: () =>
    request<Transaction>("/transactions/simulate-normal", {
      method: "POST",
    }),

  getGeminiConfig: () =>
    request<{
      status: string;
      model: string;
      has_api_key: boolean;
      note: string;
    }>("/gemini/config"),

  geminiInvestigate: (transactionId: string) =>
    request<GeminiInvestigationResponse>(
      `/gemini/investigate/${transactionId}`,
      {
        method: "POST",
      }
    ),

  simulateFraud: () =>
    request<{ login_event: unknown; transaction: Transaction }>(
      "/transactions/simulate-fraud",
      { method: "POST" }
    ),

  getAgentTools: () =>
    request<{
      status: string;
      tools: { name: string; description: string }[];
      note: string;
    }>("/agent/tools"),

  investigateTransaction: (transactionId: string) =>
    request<AgentInvestigation>(`/agent/investigate/${transactionId}`, {
      method: "POST",
    }),

  getAgentMemory: (size = 20) =>
    request<unknown[]>(`/agent/memory?size=${size}`),

  getTimeline: (transactionId: string) =>
    request<TransactionTimeline>(`/transactions/${transactionId}/timeline`),

  getFraudAlerts: (size = 30) =>
    request<Transaction[]>(`/fraud/alerts?size=${size}`),

  getCriticalAlerts: (size = 30) =>
    request<Transaction[]>(`/fraud/critical?size=${size}`),

  listCases: (size = 30) => request<FraudCase[]>(`/fraud/cases?size=${size}`),

  getAuditLogs: (transactionId: string) =>
    request<AuditLog[]>(`/fraud/audit/${transactionId}`),

  getAnalystNotes: (transactionId: string) =>
    request<AnalystNote[]>(`/fraud/notes/${transactionId}`),

  addAnalystNote: (
    transactionId: string,
    content: string,
    author = "demo_analyst"
  ) =>
    request<AnalystNote>("/fraud/notes", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        author,
        content,
      }),
    }),

  approveRecommended: (transactionId: string, approvedBy = "demo_analyst") =>
    request<ActionResponse>("/actions/approve-recommended", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
      }),
    }),

  holdPayment: (transactionId: string, approvedBy = "demo_analyst") =>
    request<ActionResponse>("/actions/hold-payment", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
      }),
    }),

  releasePayment: (transactionId: string, approvedBy = "demo_analyst") =>
    request<ActionResponse>("/actions/release-payment", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
      }),
    }),

  requestVerification: (transactionId: string, approvedBy = "demo_analyst") =>
    request<ActionResponse>("/actions/request-verification", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
      }),
    }),

  createCase: (transactionId: string, approvedBy = "demo_analyst") =>
    request<ActionResponse>("/actions/create-case", {
      method: "POST",
      body: JSON.stringify({
        transaction_id: transactionId,
        approved_by: approvedBy,
      }),
    }),
};
