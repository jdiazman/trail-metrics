import { rateLimit } from "express-rate-limit";

// Rate Limiter Mware
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 25, // Limit each IP to 25 requests per `window` (here, per 1 minute)
  message: "Too many requests from this IP, please try again later.",
});

export default limiter;
