import { Router } from "express"
import { dailyAnalysis, weeklyAnalysis } from "./ollamaController.ts"

const ollamaRouter = Router()

ollamaRouter.get("/analyze/daily", dailyAnalysis)

ollamaRouter.post("/analyze/weekly", weeklyAnalysis)

export default ollamaRouter
