import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AuthoritySessionInfo } from '../src/types/authority.ts';

// ---------------------------------------------------------------------------
// Server-Side Authority Authentication & Role Verification
// [DB SWAP POINT]: Persist claimedAdminCredential and sessions in PostgreSQL / Firestore
// ---------------------------------------------------------------------------

interface StoredCredential {
  officerName: string;
  salt: string;
  hashHex: string;
}

interface ActiveSession {
  officerName: string;
  role: 'authority';
  expiresAtMs: number;
}

const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours
const SESSION_SIGNING_SECRET =
  process.env.AUTHORITY_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

let claimedAdminCredential: StoredCredential | null = null;
const activeSessions = new Map<string, ActiveSession>();

function getConfiguredEnvPasscode(): string | null {
  const raw = process.env.AUTHORITY_PASSCODE?.trim();
  return raw && raw.length >= 6 ? raw : null;
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasscodeScrypt(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function createSignedToken(officerName: string): { token: string; expiresAtMs: number } {
  const expiresAtMs = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(24).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ officerName, role: 'authority', exp: expiresAtMs, nonce }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  const token = `${payload}.${sig}`;
  activeSessions.set(token, { officerName, role: 'authority', expiresAtMs });
  return { token, expiresAtMs };
}

export function getAuthorityAuthStatus(): {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
} {
  if (getConfiguredEnvPasscode()) {
    return { configured: true, source: 'env' };
  }
  if (claimedAdminCredential) {
    return { configured: true, source: 'claimed' };
  }
  return { configured: false, source: 'unclaimed' };
}

export function claimInitialAuthorityAccount(
  officerName: string,
  passcode: string
): { ok: true; session: AuthoritySessionInfo } | { ok: false; error: string; status: number } {
  if (getConfiguredEnvPasscode() || claimedAdminCredential) {
    return {
      ok: false,
      error: 'Authority access is already configured. Please sign in with your verified passcode.',
      status: 409,
    };
  }

  const trimmedName = officerName.trim();
  const trimmedPass = passcode.trim();
  if (trimmedName.length < 2 || trimmedName.length > 80) {
    return { ok: false, error: 'Please enter a valid authority officer name (2–80 characters).', status: 400 };
  }
  if (trimmedPass.length < 8 || trimmedPass.length > 128) {
    return { ok: false, error: 'Passcode must be at least 8 characters long.', status: 400 };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = hashPasscodeScrypt(trimmedPass, salt);
  claimedAdminCredential = { officerName: trimmedName, salt, hashHex };

  const { token, expiresAtMs } = createSignedToken(trimmedName);
  return {
    ok: true,
    session: {
      token,
      officerName: trimmedName,
      role: 'authority',
      expiresAt: new Date(expiresAtMs).toISOString(),
    },
  };
}

export function verifyAuthorityLogin(
  officerName: string,
  passcode: string
): { ok: true; session: AuthoritySessionInfo } | { ok: false; error: string; status: number } {
  const trimmedName = officerName.trim();
  const trimmedPass = passcode.trim();

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    return { ok: false, error: 'Please enter your verified officer name.', status: 400 };
  }
  if (!trimmedPass) {
    return { ok: false, error: 'Please enter your authority passcode.', status: 400 };
  }

  const envPass = getConfiguredEnvPasscode();
  if (envPass) {
    // Configured process.env passcode always overrides any claimed fallback hash
    if (!constantTimeStringMatch(trimmedPass, envPass)) {
      return { ok: false, error: 'Invalid authority credentials.', status: 401 };
    }
    const { token, expiresAtMs } = createSignedToken(trimmedName);
    return {
      ok: true,
      session: {
        token,
        officerName: trimmedName,
        role: 'authority',
        expiresAt: new Date(expiresAtMs).toISOString(),
      },
    };
  }

  if (!claimedAdminCredential) {
    return {
      ok: false,
      error: 'Authority console has not been initialized yet. Complete first-run setup first.',
      status: 403,
    };
  }

  const candidateHash = hashPasscodeScrypt(trimmedPass, claimedAdminCredential.salt);
  const valid = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'hex'),
    Buffer.from(claimedAdminCredential.hashHex, 'hex')
  );
  if (!valid) {
    return { ok: false, error: 'Invalid authority credentials.', status: 401 };
  }

  const resolvedOfficer = trimmedName || claimedAdminCredential.officerName;
  const { token, expiresAtMs } = createSignedToken(resolvedOfficer);
  return {
    ok: true,
    session: {
      token,
      officerName: resolvedOfficer,
      role: 'authority',
      expiresAt: new Date(expiresAtMs).toISOString(),
    },
  };
}

export function verifyBearerToken(token: string): ActiveSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAtMs) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeBearerToken(token: string): void {
  activeSessions.delete(token);
}

export interface AuthorityRequest extends Request {
  authority?: ActiveSession;
}

export function requireAuthority(
  req: AuthorityRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Verified authority sign-in required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifyBearerToken(token);
  if (!session || session.role !== 'authority') {
    res.status(403).json({ error: 'FORBIDDEN', message: 'Authority role verification failed or session expired.' });
    return;
  }

  req.authority = session;
  next();
}
