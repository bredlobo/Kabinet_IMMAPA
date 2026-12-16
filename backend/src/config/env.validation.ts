export const BCRYPT_COST = 12

export function getRequiredJwtSecret(rawSecret?: string): string {
  const secret = (rawSecret ?? process.env.JWT_SECRET ?? '').trim()
  if (!secret || secret.length < 16 || secret === 'dev-secret') {
    throw new Error(
      'FATAL SECURITY ERROR: JWT_SECRET wajib diset di environment (minimal 16 karakter, tidak boleh kosong atau "dev-secret").',
    )
  }
  return secret
}
