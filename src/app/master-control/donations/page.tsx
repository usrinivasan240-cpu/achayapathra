'use client';

import { useMemo, useState } from 'react';
import { mockDonations } from '@/lib/data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Gift, Search } from 'lucide-react';

const STATUS_STYLES: Record<string, string> = {
  Available: 'bg-emerald-100 text-emerald-700',
  Claimed: 'bg-amber-100 text-amber-700',
  'Picked Up': 'bg-blue-100 text-blue-700',
  Delivered: 'bg-slate-200 text-slate-700',
  Expired: 'bg-red-100 text-red-700',
  Redirected: 'bg-purple-100 text-purple-700',
  Biogas: 'bg-lime-100 text-lime-700',
  Fertilizer: 'bg-orange-200 text-orange-800',
  Pending: 'bg-yellow-100 text-yellow-800',
};

export default function DonationOversightPage() {
  const [filter, setFilter] = useState('');

  const rows = useMemo(
    () =>
      mockDonations
        .filter(
          (d) =>
            !filter ||
            d.foodName.toLowerCase().includes(filter.toLowerCase()) ||
            d.status.toLowerCase().includes(filter.toLowerCase()) ||
            d.donor?.name?.toLowerCase().includes(filter.toLowerCase())
        )
        .slice(0, 100),
    [filter]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <Gift className="h-5 w-5 text-primary" /> Donation Oversight
        </CardTitle>
        <CardDescription>Read-only cross-account view of donation records.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search food, donor or status…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Food</TableHead>
                <TableHead>Donor</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tracking ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.foodName}</TableCell>
                  <TableCell className="text-sm">{d.donor?.name}</TableCell>
                  <TableCell className="text-sm">{d.quantity}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={STATUS_STYLES[d.status] ?? ''}>{d.status}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{d.trackingId}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
