import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import {
  connectionIdParamSchema,
  createConnectionBodySchema,
  respondConnectionBodySchema,
} from "../connections/connections.schema.js";
import {
  createDemoConnectionHandler,
  getDemoWorkspaceHandler,
  resetDemoSessionHandler,
  respondDemoConnectionHandler,
} from "./demo.controller.js";

const router = Router();

router.get("/workspace", getDemoWorkspaceHandler);
router.post(
  "/connections",
  validate({ body: createConnectionBodySchema }),
  createDemoConnectionHandler
);
router.patch(
  "/connections/:id/respond",
  validate({ params: connectionIdParamSchema, body: respondConnectionBodySchema }),
  respondDemoConnectionHandler
);
router.post("/reset", resetDemoSessionHandler);

export default router;
