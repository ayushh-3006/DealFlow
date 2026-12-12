import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getValidated } from "../../middleware/validate.js";
import type {
  CreateConnectionInput,
  ListConnectionsQuery,
  RespondConnectionInput,
} from "./connections.schema.js";
import * as connectionsService from "./connections.service.js";

export async function createConnectionHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { body } = getValidated<
    Record<string, string>,
    Record<string, unknown>,
    CreateConnectionInput
  >(req);
  const connection = await connectionsService.createConnection(req.authUserId, body);
  res.status(201).json({
    success: true,
    data: connection,
  });
}

export async function listInboxHandler(req: Request, res: Response): Promise<void> {
  const authReq = req as AuthenticatedRequest;
  if (!authReq.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { query } = getValidated<Record<string, string>, ListConnectionsQuery>(req);
  const result = await connectionsService.listInbox(authReq.authUserId, query);
  res.status(200).json({
    success: true,
    ...result,
  });
}

export async function listSentHandler(req: Request, res: Response): Promise<void> {
  const authReq = req as AuthenticatedRequest;
  if (!authReq.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { query } = getValidated<Record<string, string>, ListConnectionsQuery>(req);
  const result = await connectionsService.listSent(authReq.authUserId, query);
  res.status(200).json({
    success: true,
    ...result,
  });
}

export async function respondToConnectionHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { params, body } = getValidated<
    { id: string },
    Record<string, unknown>,
    RespondConnectionInput
  >(req);
  const updated = await connectionsService.respondToConnection(params.id, req.authUserId, body);
  res.status(200).json({
    success: true,
    data: updated,
  });
}
