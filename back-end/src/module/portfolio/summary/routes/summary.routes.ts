import { Router } from "express";
import type SummaryController from "../controller/summary.controller";

export const summaryRouter = (controller: SummaryController): Router => {
  const router = Router();

  router.get("/users/:userId/portfolio", controller.get);

  return router;
};
