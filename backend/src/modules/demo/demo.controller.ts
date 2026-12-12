import type { Request, Response } from "express";
import { getValidated } from "../../middleware/validate.js";
import type {
  CreateConnectionInput,
  RespondConnectionInput,
} from "../connections/connections.schema.js";
import * as demoService from "./demo.service.js";

function readDemoSessionHeader(req: Request): string | undefined {
  const header = req.header("x-demo-session");
  return header?.trim() || undefined;
}

export function getDemoWorkspaceHandler(req: Request, res: Response): void {
  const workspace = demoService.getDemoWorkspace(readDemoSessionHeader(req));
  res.status(200).json({
    success: true,
    data: workspace,
  });
}

export function createDemoConnectionHandler(req: Request, res: Response): void {
  const { body } = getValidated<
    Record<string, string>,
    Record<string, unknown>,
    CreateConnectionInput
  >(req);
  const result = demoService.createDemoConnection(readDemoSessionHeader(req), body);
  res.status(201).json({
    success: true,
    data: result,
  });
}

export function respondDemoConnectionHandler(req: Request, res: Response): void {
  const { params, body } = getValidated<
    { id: string },
    Record<string, unknown>,
    RespondConnectionInput
  >(req);
  const result = demoService.respondDemoConnection(
    readDemoSessionHeader(req),
    params.id,
    body
  );
  res.status(200).json({
    success: true,
    data: result,
  });
}

export function resetDemoSessionHandler(req: Request, res: Response): void {
  const workspace = demoService.resetDemoSession(readDemoSessionHeader(req));
  res.status(200).json({
    success: true,
    data: workspace,
  });
}
