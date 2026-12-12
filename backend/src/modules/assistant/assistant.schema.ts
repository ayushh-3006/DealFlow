import { z } from "zod";

export const assistantHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .trim()
    .min(1, "History message cannot be empty")
    .max(1000, "History message must not exceed 1000 characters"),
});

export const assistantChatBodySchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Please enter a question (at least 2 characters)")
    .max(1000, "Question must not exceed 1000 characters"),
  history: z.array(assistantHistoryItemSchema).max(10).default([]),
});

export type AssistantChatInput = z.infer<typeof assistantChatBodySchema>;
export type AssistantHistoryItem = z.infer<typeof assistantHistoryItemSchema>;
