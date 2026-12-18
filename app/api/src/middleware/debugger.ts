import type { Request, Response, NextFunction } from "express"

export function debuggerMiddleware(req: Request, res:Response, next: NextFunction){
    console.log(`Incoming request: ${req.method} ${req.url}`)
    next()
}

export default debuggerMiddleware
