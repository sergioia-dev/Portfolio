import { Router } from "express";
import type AuthController from "../controller/auth.controller";
import type OAuthController from "../controller/oauth.controller";

export const authRouter = (
  controller: AuthController,
  oauthController: OAuthController,
): Router => {
  const router = Router();

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.post("/refresh", controller.refresh);
  router.post("/logout", controller.logout);
  router.get("/providers", oauthController.providers);
  router.get("/github", oauthController.authorize("github"));
  router.get("/github/callback", oauthController.callback("github"));
  router.get("/google", oauthController.authorize("google"));
  router.get("/google/callback", oauthController.callback("google"));

  return router;
};
