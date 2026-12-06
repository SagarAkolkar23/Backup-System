import jwt from "jsonwebtoken"
const generateAccessToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign({}, process.env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    issuer: process.env.JWT_ISSUER || "kumonole-api",
    audience: process.env.JWT_AUDIENCE || "kumonole-client",
  });
};

export default generateAccessToken