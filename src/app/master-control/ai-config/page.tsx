'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Cpu } from 'lucide-react';

const AI_FEATURES = [
  { key: 'smartMatching', name: 'Smart Donation Matching', text: 'Match donations to NGO demand using distance, expiry, capacity and need.' },
  { key: 'foodSafety', name: 'Food Safety AI', text: 'Shelf-life and safety scoring for incoming donations.' },
  { key: 'demandPrediction', name: 'Demand Prediction', text: 'Forecast demand per hunger zone.' },
  { key: 'routeOptimisation', name: 'Route Optimisation', text: 'Suggest pickup/delivery routes for volunteers.' },
  { key: 'translation', name: 'Multilingual Translation', text: 'Translate the interface and communications.' },
];

export default function AiConfigurationPage() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(AI_FEATURES.map((f) => [f.key, true]))
  );

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <Cpu className="h-5 w-5 text-primary" /> AI Configuration
        </CardTitle>
        <CardDescription>
          Toggle platform AI capabilities. Persisting these to <code className="text-xs">system_settings/global.aiConfig</code> is part of the remaining integration work.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {AI_FEATURES.map((f) => (
          <div key={f.key} className="flex items-center justify-between rounded-md border px-4 py-3">
            <div>
              <p className="text-sm font-medium">{f.name}</p>
              <p className="text-xs text-muted-foreground">{f.text}</p>
            </div>
            <Switch
              checked={!!enabled[f.key]}
              onCheckedChange={(v) => setEnabled((s) => ({ ...s, [f.key]: v }))}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
