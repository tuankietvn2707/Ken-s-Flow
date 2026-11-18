import express from "express";
import dotenv from "dotenv";
import { registerApiRoutes } from "../src/server/apiRoutes.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

registerApiRoutes(app);

export default app;

