import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getValidated } from "../../middleware/validate.js";
import type {
  CreateListingInput,
  ListListingsQuery,
  UpdateListingInput,
  UpdateListingStatusInput,
} from "./listings.schema.js";
import * as listingsService from "./listings.service.js";

export async function listListingsHandler(req: Request, res: Response): Promise<void> {
  const { query } = getValidated<Record<string, string>, ListListingsQuery>(req);
  const result = await listingsService.listListings(query);
  res.status(200).json({
    success: true,
    ...result,
  });
}

export async function listMyListingsHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const listings = await listingsService.listMyListings(req.authUserId);
  res.status(200).json({
    success: true,
    data: listings,
  });
}

export async function getListingByIdHandler(req: Request, res: Response): Promise<void> {
  const { params } = getValidated<{ id: string }>(req);
  const listing = await listingsService.getListingById(params.id);
  res.status(200).json({
    success: true,
    data: listing,
  });
}

export async function createListingHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { body } = getValidated<Record<string, string>, Record<string, unknown>, CreateListingInput>(
    req
  );
  const listing = await listingsService.createListing(req.authUserId, body);
  res.status(201).json({
    success: true,
    data: listing,
  });
}

export async function updateListingHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { params, body } = getValidated<
    { id: string },
    Record<string, unknown>,
    UpdateListingInput
  >(req);
  const listing = await listingsService.updateListing(params.id, req.authUserId, body);
  res.status(200).json({
    success: true,
    data: listing,
  });
}

export async function updateListingStatusHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.authUserId) {
    throw new AppError("Authentication required", 401);
  }
  const { params, body } = getValidated<
    { id: string },
    Record<string, unknown>,
    UpdateListingStatusInput
  >(req);
  const listing = await listingsService.updateListingStatus(params.id, req.authUserId, body);
  res.status(200).json({
    success: true,
    data: listing,
  });
}
