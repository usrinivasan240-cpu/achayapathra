import {
  Firestore,
  addDoc,
  collection,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  QrTokenRecord,
  buildQrToken,
  hashQrToken,
  validateQrTokenRecord,
} from '@/lib/qr-tokens';

export interface ConsumeResult {
  ok: boolean;
  reason: string;
  donationId?: string;
}

/**
 * Issue a single-use QR token for a donation. Returns the RAW token
 * (to be embedded in the QR image once) - only its hash is stored.
 */
export async function createQrToken(
  firestore: Firestore,
  input: { donationId: string; issuedBy: string; issuedTo: string }
): Promise<string> {
  const { rawToken, record } = buildQrToken(input);
  const tokenHash = await hashQrToken(rawToken);
  await addDoc(collection(firestore, 'qr_tokens'), {
    ...record,
    tokenHash,
    usedAt: null,
    consumedBy: null,
    createdAt: serverTimestamp(),
  });
  return rawToken;
}

/**
 * Verify and consume a QR token atomically.
 * A token can succeed at most once - the transaction re-reads the record
 * and refuses if it was already consumed or has expired.
 */
export async function verifyAndConsumeQrToken(
  firestore: Firestore,
  rawToken: string,
  consumerId: string
): Promise<ConsumeResult> {
  if (!rawToken) return { ok: false, reason: 'Empty token' };
  const tokenHash = await hashQrToken(rawToken);

  const snap = await getDocs(
    query(collection(firestore, 'qr_tokens'), where('tokenHash', '==', tokenHash))
  );
  if (snap.empty) return { ok: false, reason: 'Token not found' };

  const tokenRef = snap.docs[0].ref;

  return runTransaction(firestore, async (tx) => {
    const fresh = await tx.get(tokenRef);
    if (!fresh.exists()) return { ok: false, reason: 'Token not found' };

    const record = fresh.data() as QrTokenRecord;
    const validation = validateQrTokenRecord(record, tokenHash);
    if (!validation.valid) return { ok: false, reason: validation.reason };

    tx.update(tokenRef, { usedAt: Date.now(), consumedBy: consumerId });
    return { ok: true, reason: 'Verified', donationId: record.donationId };
  });
}
