
import { type GoalInput } from './goalSchema.ts'

export interface Goal extends GoalInput {
  id: string
  createdAt: string
}

