import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  createCompanyHandler,
  getCompanyByIdHandler,
  getMyCompanyHandler,
  listCompaniesHandler,
  updateCompanyHandler,
} from "./companies.controller.js";
import {
  companyIdParamSchema,
  createCompanyBodySchema,
  listCompaniesQuerySchema,
  updateCompanyBodySchema,
} from "./companies.schema.js";

const router = Router();

router.get("/", validate({ query: listCompaniesQuerySchema }), listCompaniesHandler);
router.get("/me", requireAuth, getMyCompanyHandler);
router.get("/:id", validate({ params: companyIdParamSchema }), getCompanyByIdHandler);
router.post(
  "/",
  requireAuth,
  validate({ body: createCompanyBodySchema }),
  createCompanyHandler
);
router.patch(
  "/:id",
  requireAuth,
  validate({ params: companyIdParamSchema, body: updateCompanyBodySchema }),
  updateCompanyHandler
);

export default router;
