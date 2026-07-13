import bcrypt from "bcryptjs"

const globalForCredentials = globalThis as typeof globalThis & {
  __aklbCredentials?: Map<string, string>
}

const credentials =
  globalForCredentials.__aklbCredentials ??
  (globalForCredentials.__aklbCredentials = new Map([["demo@aklb.dev", bcrypt.hashSync("demo123456", 10)]]))

export async function setPassword(email: string, password: string) {
  credentials.set(email.toLowerCase(), await bcrypt.hash(password, 10))
}

export async function verifyPassword(email: string, password: string) {
  const hash = credentials.get(email.toLowerCase())
  if (!hash) return false
  return bcrypt.compare(password, hash)
}

export function hasCredential(email: string) {
  return credentials.has(email.toLowerCase())
}
