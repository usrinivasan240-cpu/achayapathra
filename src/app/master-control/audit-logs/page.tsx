'use client';

import { useMemo, useState } from 'react';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Search } from 'lucide-react';

interface AuditLogDoc {
  action: string;
  actorUserId: string;
  actorRole?: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
  timestamp?: { toDate?: () => Date } | null;
}

function formatWhen(ts: AuditLogDoc['timestamp']): string {
  const date = ts && typeof ts === 'object' && 'toDate' in ts && ts.toDate ? ts.toDate() : null;
  return date ? date.toLocaleString() : 'just now';
}

export default function AuditLogsPage() {
  const firestore = useFirestore();
  const [filter, setFilter] = useState('');

  const auditQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'audit_logs'), orderBy('timestamp', 'desc'), limit(200)) : null),
    [firestore]
  );
  const { data: logs, isLoading, error } = useCollection<AuditLogDoc>(auditQuery);

  const filtered = useMemo(
    () =>
      (logs ?? []).filter(
        (l) =>
          !filter ||
          l.action.toLowerCase().includes(filter.toLowerCase()) ||
          l.resourceType.toLowerCase().includes(filter.toLowerCase()) ||
          l.actorUserId.toLowerCase().includes(filter.toLowerCase())
      ),
    [logs, filter]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <FileText className="h-5 w-5 text-primary" /> Audit Logs
        </CardTitle>
        <CardDescription>Append-only record of administrative and security-relevant actions.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Filter by action, resource or actor…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        {error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            Could not load audit logs ({error.message}). Check your Firestore rules / connection.
          </p>
        )}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Resource</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">Loading…</TableCell></TableRow>}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">No audit records.</TableCell></TableRow>
              )}
              {filtered.map((log, i) => (
                <TableRow key={i}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatWhen(log.timestamp)}</TableCell>
                  <TableCell><code className="text-xs font-medium">{log.action}</code></TableCell>
                  <TableCell className="text-xs">
                    {log.actorUserId.slice(0, 8)}…
                    {log.actorRole && <Badge variant="outline" className="ml-2 text-[10px]">{log.actorRole}</Badge>}
                  </TableCell>
                  <TableCell className="text-xs">{log.resourceType}/<span className="font-mono">{log.resourceId.slice(0, 12)}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
