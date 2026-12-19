'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { verifyAndConsumeQrToken } from '@/services/qr-token-service';
import { logAudit } from '@/lib/audit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Fingerprint, Loader2, ShieldCheck, ShieldX } from 'lucide-react';

/**
 * Verifies secure, expiring, single-use QR tokens issued for donations.
 * Consumption is atomic - a token can succeed at most once.
 */
export function SecureTokenVerifier() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { role } = useRbac();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function verify() {
    if (!firestore || !user || !token.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await verifyAndConsumeQrToken(firestore, token.trim(), user.uid);
      await logAudit(firestore, {
        actorUserId: user.uid,
        actorRole: role,
        action: res.ok ? 'qr.token_consumed' : 'qr.token_rejected',
        resourceType: 'qr_token',
        resourceId: res.donationId ?? 'unknown',
        metadata: { reason: res.reason },
      });
      setResult(
        res.ok
          ? { ok: true, message: `Verified! Token consumed for donation ${res.donationId}.` }
          : { ok: false, message: res.reason }
      );
      if (res.ok) setToken('');
    } catch (e) {
      setResult({ ok: false, message: String(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-none shadow-lg bg-white/70 backdrop-blur-sm overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-100 border border-indigo-200">
            <Fingerprint className="h-4 w-4 text-indigo-600" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold">Secure Token Verification</CardTitle>
            <CardDescription className="text-xs">
              Hashed · expiring · single-use tokens (10 min TTL)
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Input
          placeholder="Paste the secure token…"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          disabled={busy}
        />
        <Button className="w-full" onClick={verify} disabled={busy || !token.trim()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
          Verify & consume
        </Button>
        {result && (
          <div className={`flex items-center gap-2 rounded-md border p-3 text-sm ${result.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800'}`}>
            {result.ok ? <ShieldCheck className="h-4 w-4" /> : <ShieldX className="h-4 w-4" />}
            <span>{result.message}</span>
            <Badge variant="secondary" className="ml-auto text-[10px]">{result.ok ? 'consumed' : 'rejected'}</Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
