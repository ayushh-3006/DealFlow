import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  createListingHandler,
  getListingByIdHandler,
  listListingsHandler,
  listMyListingsHandler,
  updateListingHandler,
  updateListingStatusHandler,
} from "./listings.controller.js";
import {
  createListingBodySchema,
  listingIdParamSchema,
  listListingsQuerySchema,
  updateListingBodySchema,
  updateListingStatusBodySchema,
} from "./listings.schema.js";

const router = Router();

router.get("/", validate({ query: listListingsQuerySchema }), listListingsHandler);
router.get("/mine", requireAuth, listMyListingsHandler);
router.get("/:id", validate({ params: listingIdParamSchema }), getListingByIdHandler);
router.post(
  "/",
  requireAuth,
  validate({ body: createListingBodySchema }),
  createListingHandler
);
router.patch(
  "/:id",
  requireAuth,
  validate({ params: listingIdParamSchema, body: updateListingBodySchema }),
  updateListingHandler
);
router.patch(
  "/:id/status",
  requireAuth,
  validate({ params: listingIdParamSchema, body: updateListingStatusBodySchema }),
  updateListingStatusHandler
);

export default router;
