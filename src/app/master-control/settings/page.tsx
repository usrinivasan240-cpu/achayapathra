'use client';

import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { logAudit } from '@/lib/audit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Settings, Save, Loader2 } from 'lucide-react';

interface SystemSettings {
  emergencyMode?: boolean;
  maintenanceMode?: boolean;
  autoMatchEnabled?: boolean;
  announcementText?: string;
}

export default function SystemConfigurationPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { role } = useRbac();
  const { toast } = useToast();
  const [settings, setSettings] = useState<SystemSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!firestore) return;
    getDoc(doc(firestore, 'system_settings', 'global'))
      .then((snap) => setSettings(snap.exists() ? (snap.data() as SystemSettings) : {}))
      .catch(() => setSettings({}))
      .finally(() => setLoading(false));
  }, [firestore]);

  async function save() {
    if (!firestore || !user) return;
    setSaving(true);
    try {
      await setDoc(doc(firestore, 'system_settings', 'global'), settings, { merge: true });
      await logAudit(firestore, {
        actorUserId: user.uid,
        actorRole: role,
        action: 'settings.updated',
        resourceType: 'system_settings',
        resourceId: 'global',
        metadata: settings as Record<string, unknown>,
      });
      toast({ title: 'Settings saved' });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Save failed', description: String(e) });
    } finally {
      setSaving(false);
    }
  }

  const toggle = (key: keyof SystemSettings) => (
    <div className="flex items-center justify-between rounded-md border px-4 py-3">
      <div>
        <p className="text-sm font-medium">{key === 'emergencyMode' ? 'Emergency Mode' : key === 'maintenanceMode' ? 'Maintenance Mode' : 'Auto-Matching'}</p>
        <p className="text-xs text-muted-foreground">
          {key === 'emergencyMode'
            ? 'Activate platform-wide emergency operations.'
            : key === 'maintenanceMode'
              ? 'Show a maintenance notice across the platform.'
              : 'Let the AI matcher pair donations with NGO demand automatically.'}
        </p>
      </div>
      <Switch
        checked={!!settings[key]}
        onCheckedChange={(v) => setSettings((s) => ({ ...s, [key]: v }))}
      />
    </div>
  );

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <Settings className="h-5 w-5 text-primary" /> System Configuration
        </CardTitle>
        <CardDescription>Platform-wide settings. Stored in system_settings/global; writes are Super Admin only.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
          </div>
        ) : (
          <>
            {toggle('emergencyMode')}
            {toggle('maintenanceMode')}
            {toggle('autoMatchEnabled')}
            <div className="space-y-2">
              <Label htmlFor="announcement">Announcement text</Label>
              <Input
                id="announcement"
                placeholder="Shown to all users when set…"
                value={settings.announcementText ?? ''}
                onChange={(e) => setSettings((s) => ({ ...s, announcementText: e.target.value }))}
              />
            </div>
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save configuration
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
