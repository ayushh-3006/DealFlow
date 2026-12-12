import { apiFetch } from "./api";

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantChatResponse {
  reply: string;
  model: string;
}

export const ASSISTANT_SUGGESTED_QUESTIONS = [
  "What is DealFlow?",
  "How does matching work?",
  "Why was a company excluded?",
  "How can I connect with a business?",
] as const;

export async function askDealFlowAssistant(
  message: string,
  history: AssistantMessage[] = []
): Promise<AssistantChatResponse> {
  const res = await apiFetch<{ success: boolean; data: AssistantChatResponse }>(
    "/api/v1/assistant/chat",
    {
      method: "POST",
      body: JSON.stringify({
        message: message.trim(),
        history: history.slice(-10),
      }),
    }
  );
  return res.data;
}
