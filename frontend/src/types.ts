export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type TransactionStatus =
  | "ALLOWED"
  | "ALLOW_WITH_MONITORING"
  | "REVIEW"
  | "HELD_FOR_REVIEW"
  | "HELD"
  | "RELEASED";

export interface Transaction {
  transaction_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_type: string;
  beneficiary_id: string;
  device_id: string;
  ip: string;
  location: string;
  merchant_category: string;
  risk_score: number;
  risk_level: RiskLevel;
  status: TransactionStatus | string;
  triggered_rules: string[];
  scoring_latency_ms: number;
  timestamp: string;
}

export interface LoginEvent {
  event_id: string;
  user_id: string;
  device_id: string;
  ip: string;
  success: boolean;
  location: string;
  is_new_device: boolean;
  timestamp: string;
}

export interface DeviceEvent {
  device_id: string;
  first_seen: string;
  linked_users: string[];
  linked_fraud_cases: string[];
  risk_tag: string;
  device_reputation_score: number;
}

export interface BeneficiaryEvent {
  beneficiary_id: string;
  received_from_users_30min: number;
  total_received_30min: number;
  high_risk_sources: number;
  linked_cases: string[];
  mule_score: number;
  last_activity: string;
}

export interface TransactionTimeline {
  transaction: Transaction;
  login_events: LoginEvent[];
  device_events: DeviceEvent[];
  beneficiary_events: BeneficiaryEvent[];
}

export interface FraudCase {
  case_id: string;
  transaction_id: string;
  user_id: string;
  risk_level: string;
  evidence: string[] | string;
  status: string;
  created_by: string;
  created_at: string;
}

export interface AuditLog {
  audit_id: string;
  actor: string;
  action: string;
  transaction_id: string;
  details: string;
  timestamp: string;
}

export interface AnalystNote {
  note_id: string;
  transaction_id: string;
  author: string;
  content: string;
  created_at: string;
}

export interface ActionResponse {
  status: string;
  message?: string;
  transaction_id: string;
  action?: string;
  actions_taken?: string[];
  case?: FraudCase;
  audit?: AuditLog[] | AuditLog;
}
export interface AgentToolTrace {
  tool_name: string;
  status: string;
  latency_ms: number;
  output_summary: string;
  error?: string | null;
}

export interface AgentTimelineItem {
  type: string;
  title: string;
  timestamp: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical" | string;
}

export interface AgentInvestigation {
  transaction_id: string;
  risk_score: number;
  risk_level: string;
  status: string;
  verdict: string;
  confidence: number;
  evidence: string[];
  timeline: AgentTimelineItem[];
  recommended_actions: string[];
  elastic_tools_used: AgentToolTrace[];
  raw_tool_outputs: Record<string, unknown>;
  summary_id: string | null;
  summary_saved: boolean;
}
export interface GeminiMcpMapping {
  phase3_tool: string;
  elastic_mcp_tool: string;
  purpose: string;
}

export interface GeminiAgentResult {
  mode: string;
  executive_summary: string;
  fraud_story: string;
  analyst_reasoning: string[];
  customer_safe_message: string;
  recommended_actions: string[];
  human_approval_required: boolean;
  risk_confidence: number;
  elastic_mcp_mapping: GeminiMcpMapping[];
  demo_note: string;
}

export interface GeminiInvestigationResponse {
  transaction_id: string;
  gemini_status: "live" | "fallback" | string;
  gemini_error?: string | null;
  model: string;
  latency_ms: number;
  phase3_elastic_investigation: AgentInvestigation;
  gemini_agent_result: GeminiAgentResult;
}
export interface WorkflowRun {
  workflow_id: string;
  transaction_id: string;
  approved_by: string;
  requested_actions: string[];
  executed_actions: string[];
  failed_actions: string[];
  status: string;
  started_at: string;
  completed_at: string;
  latency_ms: number;
  details: Record<string, unknown>;
}
