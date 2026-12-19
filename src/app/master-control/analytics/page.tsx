'use client';

import { mockPlatformAnalytics, mockDistricts } from '@/lib/data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Users, Utensils, Leaf, TrendingUp } from 'lucide-react';

export default function PlatformAnalyticsPage() {
  const a = mockPlatformAnalytics;
  const stats = [
    { label: 'Total Users', value: a.totalUsers.toLocaleString(), icon: Users },
    { label: 'Meals Served', value: a.totalMealsServed.toLocaleString(), icon: Utensils },
    { label: 'Kg Rescued', value: a.totalKgRescued.toLocaleString(), icon: TrendingUp },
    { label: 'CO₂ Saved (kg)', value: a.totalCO2Saved.toLocaleString(), icon: Leaf },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-headline text-lg font-bold">
          <BarChart className="h-5 w-5 text-primary" /> Platform Analytics
        </h2>
        <p className="text-sm text-muted-foreground">Platform-wide operational and impact metrics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold leading-none">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">District Breakdown</CardTitle>
          <CardDescription>Donations, meals and hunger risk per district.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>District</TableHead>
                  <TableHead className="text-right">Donations</TableHead>
                  <TableHead className="text-right">Meals</TableHead>
                  <TableHead className="text-right">NGOs</TableHead>
                  <TableHead className="text-right">Hunger Risk</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockDistricts.slice(0, 12).map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.name}</TableCell>
                    <TableCell className="text-right">{d.totalDonations.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{d.totalMealsServed.toLocaleString()}</TableCell>
                    <TableCell className="text-right">{d.totalNGOs}</TableCell>
                    <TableCell className="text-right">{d.hungerRiskScore.toFixed(1)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
