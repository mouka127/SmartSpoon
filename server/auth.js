import { getAuth } from "@clerk/express";

export function requireUser(req, res) {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Du behöver vara inloggad." });
    return null;
  }
  return userId;
}
