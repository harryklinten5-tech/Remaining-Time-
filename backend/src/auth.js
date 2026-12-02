import jwt from "jsonwebtoken";

export function createAuthMiddleware({ jwtSecret }) {
  return function authenticate(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    try {
      req.user = jwt.verify(token, jwtSecret);
      return next();
    } catch {
      return res.status(401).json({ success: false, message: "Session expired or invalid. Please sign in again." });
    }
  };
}
