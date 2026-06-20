'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { RefreshCw, Bell, CheckCircle, Copy } from 'lucide-react';

function CodeBlock({ code }: { code: string }) {
  const copy = () => { navigator.clipboard.writeText(code); toast.success('Copied!'); };
  return (
    <div className="relative mt-2 rounded-lg bg-gray-900 px-4 py-3 pr-10 font-mono text-xs text-green-400 overflow-x-auto">
      <pre>{code}</pre>
      <button onClick={copy} className="absolute right-2 top-2 text-gray-500 hover:text-white">
        <Copy size={13} />
      </button>
    </div>
  );
}

export default function AdminPage() {
  const [scraping, setScraping] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-app.vercel.app';

  const triggerScrape = async () => {
    setScraping(true);
    try {
      const secret = prompt('Enter your CRON_SECRET:');
      if (!secret) return;
      const res  = await fetch(`/api/cron/scrape?secret=${secret}`);
      const data = await res.json();
      if (data.success) {
        toast.success(`✅ Done! ${data.scrape?.banks} banks scraped, ${data.alerts?.dispatched ?? 0} alerts sent`);
      } else {
        toast.error(data.error || 'Scrape failed');
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setScraping(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-500">EthioBanks.com — platform management</p>
      </div>

      {/* Manual trigger */}
      <div className="mb-8 grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E0DDD6] bg-white p-5">
          <div className="mb-1 flex items-center gap-2 text-sm font-bold text-gray-800">
            <RefreshCw size={15} className="text-[#1B6B45]" /> Manual Scrape
          </div>
          <div className="mb-4 text-xs text-gray-400">
            Fetch rates from all 19 banks, recompute rankings, dispatch alerts
          </div>
          <button
            onClick={triggerScrape}
            disabled={scraping}
            className="w-full rounded-lg bg-[#1B6B45] py-2 text-xs font-bold text-white hover:bg-[#155536] disabled:opacity-50"
          >
            {scraping ? '⏳ Running…' : '▶ Run Now'}
          </button>
        </div>

        <div className="rounded-xl border border-[#E0DDD6] bg-white p-5">
          <div className="mb-1 flex items-center gap-2 text-sm font-bold text-gray-800">
            <Bell size={15} className="text-[#0D4F8C]" /> Cron Endpoint
          </div>
          <div className="mb-2 text-xs text-gray-400">Use this URL in cron-job.org or GitHub Actions</div>
          <div className="rounded-lg bg-gray-50 px-3 py-2 font-mono text-[10px] text-gray-600 break-all">
            {appUrl}/api/cron/scrape?secret=YOUR_CRON_SECRET
          </div>
          <button
            onClick={() => { navigator.clipboard.writeText(`${appUrl}/api/cron/scrape?secret=YOUR_CRON_SECRET`); toast.success('Copied!'); }}
            className="mt-2 w-full rounded-lg border border-[#E0DDD6] py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
          >
            Copy URL
          </button>
        </div>
      </div>

      {/* Hobby plan cron fix guide */}
      <div className="mb-6 rounded-xl border-2 border-amber-300 bg-amber-50 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-800">
          ⚠️ Vercel Hobby Plan — Cron Frequency Fix
        </div>
        <p className="mb-4 text-xs text-amber-700">
          Vercel Hobby only allows 1 cron/day. Use one of these free options for 3-hour updates:
        </p>

        {/* Option 1: GitHub Actions */}
        <div className="mb-4">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
            <CheckCircle size={12} className="text-green-600" /> Option 1 — GitHub Actions (recommended, free)
          </div>
          <p className="mb-1 text-xs text-gray-500">
            Already included in this project at <code className="rounded bg-gray-100 px-1">.github/workflows/cron.yml</code>.
            Just add these 2 secrets to your GitHub repo:
          </p>
          <div className="rounded-lg bg-gray-100 p-3 text-xs font-mono text-gray-700 space-y-1">
            <div>Repository → Settings → Secrets → Actions → New secret</div>
            <div className="text-[#1B6B45] font-bold">VERCEL_APP_URL = your-app.vercel.app</div>
            <div className="text-[#1B6B45] font-bold">CRON_SECRET    = (same value as in Vercel env vars)</div>
          </div>
          <p className="mt-1 text-[11px] text-gray-400">GitHub Actions runs the scrape every 3 hours for free on all plans.</p>
        </div>

        {/* Option 2: cron-job.org */}
        <div className="mb-4">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
            <CheckCircle size={12} className="text-green-600" /> Option 2 — cron-job.org (free)
          </div>
          <ol className="ml-4 list-decimal space-y-1 text-xs text-gray-600">
            <li>Sign up free at <a href="https://cron-job.org" target="_blank" className="text-[#1B6B45] underline">cron-job.org</a></li>
            <li>Create new cron job → set URL to the endpoint above</li>
            <li>Schedule: <code className="rounded bg-gray-100 px-1">0 */3 * * *</code> (every 3 hours)</li>
            <li>Method: GET → Save → Done</li>
          </ol>
        </div>

        {/* Option 3: Vercel Pro */}
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-gray-700">
            <CheckCircle size={12} className="text-blue-600" /> Option 3 — Upgrade to Vercel Pro ($20/mo)
          </div>
          <p className="mb-1 text-xs text-gray-500">Change <code className="rounded bg-gray-100 px-1">vercel.json</code> cron schedule back to:</p>
          <CodeBlock code={`"crons": [
  { "path": "/api/cron/scrape", "schedule": "0 */3 * * *" },
  { "path": "/api/cron/alerts", "schedule": "*/30 5-15 * * 1-5" }
]`} />
        </div>
      </div>

      {/* Current cron schedule */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-gray-500">Current Schedule</h2>
        <div className="overflow-hidden rounded-xl border border-[#E0DDD6] bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E0DDD6] text-[11px] uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 text-left">Job</th>
                <th className="px-4 py-3 text-left">Trigger</th>
                <th className="px-4 py-3 text-left">What it does</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  job: 'Scrape + Rankings + Alerts',
                  trigger: 'Every 3h via GitHub Actions / cron-job.org',
                  desc: 'Fetches all 19 bank rates, recomputes rankings, dispatches triggered alerts',
                },
                {
                  job: 'Daily Vercel Cron (fallback)',
                  trigger: '0 6 * * * (6:00 AM UTC = 9:00 AM EAT)',
                  desc: 'Same as above — ensures daily run even if external cron fails',
                },
              ].map((row, i) => (
                <tr key={i} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-3 font-medium text-sm">{row.job}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.trigger}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{row.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
