import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  createConnectionHandler,
  listInboxHandler,
  listSentHandler,
  respondToConnectionHandler,
} from "./connections.controller.js";
import {
  connectionIdParamSchema,
  createConnectionBodySchema,
  listConnectionsQuerySchema,
  respondConnectionBodySchema,
} from "./connections.schema.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  validate({ body: createConnectionBodySchema }),
  createConnectionHandler
);
router.get(
  "/inbox",
  requireAuth,
  validate({ query: listConnectionsQuerySchema }),
  listInboxHandler
);
router.get(
  "/sent",
  requireAuth,
  validate({ query: listConnectionsQuerySchema }),
  listSentHandler
);
router.patch(
  "/:id/respond",
  requireAuth,
  validate({ params: connectionIdParamSchema, body: respondConnectionBodySchema }),
  respondToConnectionHandler
);

export default router;
