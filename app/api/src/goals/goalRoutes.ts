import { Router } from "express"
import { updateGoal, deleteGoal, getGoals, insertGoal } from "./goalsController.ts"

const goalsRouter = Router()

goalsRouter.get('/', getGoals)
goalsRouter.post('/', insertGoal)

goalsRouter.put('/:id', updateGoal)
goalsRouter.delete('/:id', deleteGoal)

export default goalsRouter