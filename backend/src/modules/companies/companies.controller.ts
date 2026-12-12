import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getValidated } from "../../middleware/validate.js";
import type {
  CreateCompanyInput,
  ListCompaniesQuery,
  UpdateCompanyInput,
} from "./companies.schema.js";
import * as companiesService from "./companies.service.js";

export async function listCompaniesHandler(req: Request, res: Response): Promise<void> {
  const { query } = getValidated<Record<string, string>, ListCompaniesQuery>(req);
  const result = await companiesService.listCompanies(query);
  res.status(200).json({
    success: true,
    ...result,
  });
}

export async function getMyCompanyHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const company = await companiesService.getMyCompany(req.authUserId);
  res.status(200).json({
    success: true,
    data: company,
  });
}

export async function getCompanyByIdHandler(req: Request, res: Response): Promise<void> {
  const { params } = getValidated<{ id: string }>(req);
  const company = await companiesService.getCompanyById(params.id);
  res.status(200).json({
    success: true,
    data: company,
  });
}

export async function createCompanyHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { body } = getValidated<Record<string, string>, Record<string, unknown>, CreateCompanyInput>(
    req
  );
  const company = await companiesService.createCompany(req.authUserId, body);
  res.status(201).json({
    success: true,
    data: company,
  });
}

export async function updateCompanyHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { params, body } = getValidated<
    { id: string },
    Record<string, unknown>,
    UpdateCompanyInput
  >(req);
  const company = await companiesService.updateCompany(params.id, req.authUserId, body);
  res.status(200).json({
    success: true,
    data: company,
  });
}
