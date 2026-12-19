'use client';

import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  Smartphone, Download, ShieldCheck, Wifi, MapPin, HeartHandshake,
  Share2, Bell, CheckCircle2, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const APK_PATH = '/downloads/achayapathra.apk';
const APK_SIZE = '10 KB';
const VERSION = '1.0';

const FEATURES = [
  { icon: HeartHandshake, title: 'Full Dashboard', text: 'Donations, NGOs, live maps and impact stats - the complete Achayapathra experience.' },
  { icon: MapPin, title: 'Live Maps', text: 'Hunger zones, biogas plants and fertilizer centres across Tamil Nadu.' },
  { icon: ShieldCheck, title: 'QR Verification', text: 'Verify certificates and donation tracking IDs on the go.' },
  { icon: Wifi, title: 'Always Up to Date', text: 'The app loads the live dashboard, so new features appear instantly - no reinstall needed.' },
  { icon: Bell, title: 'Native Feel', text: 'Full-screen, back-button navigation and location support.' },
  { icon: Share2, title: 'Lightweight', text: `Just ${APK_SIZE} - installs in seconds on Android 5.0+ phones.` },
];

const STEPS = [
  'Tap the Download APK button on your Android phone.',
  'Open the downloaded file (check your Downloads folder or notification shade).',
  'If asked, allow "Install unknown apps" for your browser or Files app.',
  'Tap Install - the Achayapathra app is ready. Open it and sign in as usual.',
];

export default function ApkPage() {
  return (
    <div className="min-h-screen bg-muted/40">
      <div className="mx-auto max-w-5xl px-4 py-10 md:py-16">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Achayapathra
        </Link>

        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            <div>
              <Badge className="mb-4" variant="secondary">
                <Smartphone className="mr-1 h-3.5 w-3.5" /> Android App
              </Badge>
              <h1 className="font-headline text-4xl font-bold tracking-tight md:text-5xl">
                Achayapathra APK
              </h1>
              <p className="mt-3 max-w-xl text-lg text-muted-foreground">
                Carry the circular food economy platform in your pocket.
                Download the app free - for donors, NGOs, volunteers and
                government partners.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <a href={APK_PATH} download="achayapathra.apk">
                    <Download className="mr-2 h-5 w-5" /> Download APK
                  </a>
                </Button>
                <span className="text-sm text-muted-foreground">
                  v{VERSION} · {APK_SIZE} · Android 5.0+
                </span>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="font-headline">What&apos;s inside</CardTitle>
                <CardDescription>
                  One app, the whole platform.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 sm:grid-cols-2">
                {FEATURES.map((f) => (
                  <div key={f.title} className="flex gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <f.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{f.title}</p>
                      <p className="text-sm text-muted-foreground">{f.text}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-headline">How to install</CardTitle>
                <CardDescription>About a minute, no Play Store needed.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4">
                  {STEPS.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      <span className="text-sm">{step}</span>
                    </li>
                  ))}
                </ol>
                <Separator className="my-5" />
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  Official build of Achayapathra. Only install from this page -
                  don&apos;t trust APKs from other sites.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="mx-auto w-full max-w-xs">
              <CardHeader className="text-center">
                <CardTitle className="font-headline text-lg">Scan to download</CardTitle>
                <CardDescription>Open the camera on your phone.</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pb-6">
                <div className="rounded-xl bg-white p-4 shadow-sm">
                  <QRCodeSVG value={`https://achayapathra.vercel.app${APK_PATH}`} size={200} />
                </div>
              </CardContent>
            </Card>

            <Card className="mx-auto w-full max-w-xs">
              <CardContent className="space-y-3 pt-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Version</span>
                  <span className="font-medium">{VERSION}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-medium">{APK_SIZE}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Requires</span>
                  <span className="font-medium">Android 5.0+</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price</span>
                  <span className="flex items-center gap-1 font-medium text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Free
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
