import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.js";
import type { AssistantChatInput } from "./assistant.schema.js";
import * as assistantService from "./assistant.service.js";

export async function assistantChatHandler(req: Request, res: Response): Promise<void> {
  const { body } = getValidated<Record<string, string>, Record<string, unknown>, AssistantChatInput>(
    req
  );
  const result = await assistantService.chatWithAssistant(body);
  res.status(200).json({
    success: true,
    data: result,
  });
}
