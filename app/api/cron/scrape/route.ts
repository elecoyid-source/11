import { NextRequest, NextResponse } from 'next/server';
import { scrapeAllBanks, computeRankings } from '@/lib/scrapers/engine';
import { prisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  // Vercel Hobby: called once daily via vercel.json cron (0 6 * * *)
  // For more frequent updates, call this endpoint from cron-job.org (free)
  // using: https://your-app.vercel.app/api/cron/scrape?secret=YOUR_CRON_SECRET

  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const manualSecret = req.nextUrl.searchParams.get('secret');

  const isVercelCron  = authHeader === `Bearer ${cronSecret}`;
  const isExternalCron = manualSecret === cronSecret;

  if (!isVercelCron && !isExternalCron) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const startedAt = Date.now();
  const results: Record<string, any> = {};

  try {
    // 1. Scrape all bank rates
    console.log(`[CRON] Starting scrape at ${new Date().toISOString()}`);
    const scrapeResult = await scrapeAllBanks();
    results.scrape = scrapeResult;
    console.log(`[CRON] Scrape done: ${scrapeResult.banks} banks`);

    // 2. Compute daily rankings
    const rankResult = await computeRankings();
    results.rankings = rankResult;
    console.log(`[CRON] Rankings done`);

    // 3. Dispatch pending rate alerts
    const alertResult = await dispatchAlerts();
    results.alerts = alertResult;
    console.log(`[CRON] Alerts done: ${alertResult.dispatched} dispatched`);

    return NextResponse.json({
      success:   true,
      timestamp: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      ...results,
    });
  } catch (err: any) {
    console.error('[CRON] Error:', err.message);
    return NextResponse.json({ error: err.message, partial: results }, { status: 500 });
  }
}

async function dispatchAlerts() {
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const alerts = await prisma.rateAlert.findMany({
    where: { isActive: true, isTriggered: false },
    include: { user: true },
  });

  let dispatched = 0;

  for (const alert of alerts) {
    const rate = await prisma.exchangeRate.findFirst({
      where: { bankId: alert.bankId, currencyCode: alert.currencyCode, rateDate: today },
    });
    if (!rate) continue;

    const current = Number(rate.sellingRate);
    const target  = Number(alert.targetRate);
    const triggered =
      (alert.direction === 'above' && current >= target) ||
      (alert.direction === 'below' && current <= target);

    if (!triggered) continue;

    // Email via SendGrid
    if (alert.channel === 'email' && alert.user.email && process.env.SENDGRID_API_KEY) {
      await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: alert.user.email }] }],
          from: { email: process.env.EMAIL_FROM || 'noreply@ethiobanks.com', name: 'EthioBanks.com' },
          subject: `Rate Alert: ${alert.currencyCode} is now ${current.toFixed(2)} ETB`,
          content: [{
            type: 'text/html',
            value: `
              <h2>Your EthioBanks Rate Alert Triggered!</h2>
              <p><strong>${alert.currencyCode}</strong> sell rate: <strong>${current.toFixed(2)} ETB</strong></p>
              <p>Your target: ${alert.direction} ${target} ETB</p>
              <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/rates">View live rates →</a></p>
            `,
          }],
        }),
      }).catch(e => console.error('Email error:', e.message));
    }

    // Telegram
    if (alert.channel === 'telegram' && alert.user.telegramChatId && process.env.TELEGRAM_BOT_TOKEN) {
      await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: alert.user.telegramChatId,
            text: `🔔 EthioBanks Alert\n${alert.currencyCode} sell rate: *${current.toFixed(2)} ETB*\nTarget: ${alert.direction} ${target}\n[View rates](${process.env.NEXT_PUBLIC_APP_URL}/rates)`,
            parse_mode: 'Markdown',
          }),
        }
      ).catch(e => console.error('Telegram error:', e.message));
    }

    await prisma.rateAlert.update({
      where: { id: alert.id },
      data:  { isTriggered: true, triggeredAt: new Date() },
    });
    dispatched++;
  }

  return { checked: alerts.length, dispatched };
}
