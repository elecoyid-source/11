import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Protect with CRON_SECRET so only you can run it
export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Check if already seeded
    const bankCount = await prisma.bank.count();
    if (bankCount > 0) {
      return NextResponse.json({
        message: `Already seeded — ${bankCount} banks found. Add ?force=true to re-seed.`,
        banks: bankCount,
      });
    }

    const force = req.nextUrl.searchParams.get('force') === 'true';
    if (bankCount > 0 && !force) {
      return NextResponse.json({ message: 'Already seeded', banks: bankCount });
    }

    const results: Record<string, number> = {};

    // ── 1. Seed Banks ─────────────────────────────────────────────
    const BANKS = [
      { slug:'commercial-bank-ethiopia',   name:'Commercial Bank of Ethiopia',   shortCode:'CBE', bankType:'state_owned',  scrapeUrl:'https://www.combanketh.et/en/exchange-rate',            scrapeType:'html_table' },
      { slug:'development-bank-ethiopia',  name:'Development Bank of Ethiopia',  shortCode:'DBE', bankType:'state_owned',  scrapeUrl:null, scrapeType:'manual' },
      { slug:'awash-bank',                 name:'Awash Bank S.C.',               shortCode:'AWB', bankType:'private',      scrapeUrl:'https://awashbank.com/exchange-rate/', scrapeType:'html_table' },
      { slug:'dashen-bank',                name:'Dashen Bank S.C.',              shortCode:'DSH', bankType:'private',      scrapeUrl:'https://www.dashenbank.com/exchange-rate', scrapeType:'html_table' },
      { slug:'bank-of-abyssinia',          name:'Bank of Abyssinia S.C.',        shortCode:'BOA', bankType:'private',      scrapeUrl:'https://www.bankofabyssinia.com/exchange-rate/', scrapeType:'html_table' },
      { slug:'wegagen-bank',               name:'Wegagen Bank S.C.',             shortCode:'WGB', bankType:'private',      scrapeUrl:'https://www.wegagenbank.com/exchange-rate', scrapeType:'html_table' },
      { slug:'united-bank',                name:'United Bank S.C.',              shortCode:'UNB', bankType:'private',      scrapeUrl:'https://www.unitedbank.com.et/exchange-rate', scrapeType:'html_table' },
      { slug:'nib-international-bank',     name:'Nib International Bank S.C.',   shortCode:'NIB', bankType:'private',      scrapeUrl:'https://www.nibbank.com/exchange-rate', scrapeType:'html_table' },
      { slug:'lion-international-bank',    name:'Lion International Bank S.C.',  shortCode:'LIB', bankType:'private',      scrapeUrl:'https://www.lionbank.com/exchange-rate', scrapeType:'html_table' },
      { slug:'cooperative-bank-oromia',    name:'Cooperative Bank of Oromia',    shortCode:'CBO', bankType:'cooperative',  scrapeUrl:'https://www.coopbankoromia.com.et/exchange-rate/', scrapeType:'html_table' },
      { slug:'oromia-international-bank',  name:'Oromia International Bank S.C.',shortCode:'OIB', bankType:'private',      scrapeUrl:'https://www.oromiainternationalbank.com/exchange-rate', scrapeType:'html_table' },
      { slug:'berhan-bank',                name:'Berhan Bank S.C.',              shortCode:'BRH', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'bunna-international-bank',   name:'Bunna International Bank S.C.', shortCode:'BNA', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'abay-bank',                  name:'Abay Bank S.C.',                shortCode:'ABY', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'addis-international-bank',   name:'Addis International Bank S.C.', shortCode:'AIB', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'debub-global-bank',          name:'Debub Global Bank S.C.',        shortCode:'DGB', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'enat-bank',                  name:'Enat Bank S.C.',                shortCode:'ENT', bankType:'private',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'zamzam-bank',                name:'ZamZam Bank S.C.',              shortCode:'ZZB', bankType:'islamic',      scrapeUrl:null, scrapeType:'manual' },
      { slug:'hijra-bank',                 name:'Hijra Bank S.C.',               shortCode:'HJB', bankType:'islamic',      scrapeUrl:null, scrapeType:'manual' },
    ];

    for (const b of BANKS) {
      await prisma.bank.upsert({
        where:  { slug: b.slug },
        update: {},
        create: { ...b, isActive: true } as any,
      });
    }
    results.banks = BANKS.length;

    // ── 2. Seed ESX Securities ────────────────────────────────────
    const ESX = [
      { ticker:'CBE',    companyName:'Commercial Bank of Ethiopia',  instrumentType:'equity',          sector:'Banking',    listedDate:new Date('2024-01-15') },
      { ticker:'AWB',    companyName:'Awash Bank S.C.',              instrumentType:'equity',          sector:'Banking',    listedDate:new Date('2024-03-01') },
      { ticker:'ETHTEL', companyName:'Ethio Telecom',                instrumentType:'equity',          sector:'Telecom',    listedDate:new Date('2024-06-10') },
      { ticker:'EPACK',  companyName:'Ethiopian Packaging Industry', instrumentType:'equity',          sector:'Industry',   listedDate:new Date('2024-08-20') },
      { ticker:'ENASH',  companyName:'Enash Trading S.C.',           instrumentType:'equity',          sector:'Trade',      listedDate:new Date('2024-09-05') },
      { ticker:'NBE3Y',  companyName:'NBE 3-Year Treasury Bond',     instrumentType:'government_bond', sector:'Government', listedDate:new Date('2024-01-01'), couponRate:10.5, maturityDate:new Date('2027-01-01') },
      { ticker:'NBE5Y',  companyName:'NBE 5-Year Treasury Bond',     instrumentType:'government_bond', sector:'Government', listedDate:new Date('2024-01-01'), couponRate:11.0, maturityDate:new Date('2029-01-01') },
      { ticker:'CBEBD1', companyName:'CBE Corporate Bond Series 1',  instrumentType:'corporate_bond',  sector:'Banking',    listedDate:new Date('2024-04-01'), couponRate:13.5, maturityDate:new Date('2027-04-01') },
    ];

    for (const s of ESX) {
      await prisma.capitalMarketSecurity.upsert({
        where:  { ticker: s.ticker },
        update: {},
        create: { ...s, isActive: true } as any,
      });
    }
    results.securities = ESX.length;

    // ── 3. Seed Sample Exchange Rates ─────────────────────────────
    const banks = await prisma.bank.findMany();
    const CURRENCIES = [
      { code:'USD', mult:1.000 }, { code:'EUR', mult:1.085 },
      { code:'GBP', mult:1.270 }, { code:'SAR', mult:0.267 },
      { code:'AED', mult:0.272 }, { code:'CNY', mult:0.138 },
    ];
    const today = new Date(); today.setHours(0,0,0,0);
    let rateCount = 0;

    for (const bank of banks) {
      const seed = bank.shortCode.split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0);
      const variance = ((seed % 20) - 10) * 0.1;
      const base = 120.5 + variance;

      for (const cur of CURRENCIES) {
        const buy    = parseFloat((base * cur.mult - 1.6).toFixed(4));
        const sell   = parseFloat((base * cur.mult + 0.4).toFixed(4));
        const mid    = parseFloat(((buy + sell) / 2).toFixed(4));
        const spread = parseFloat((sell - buy).toFixed(4));

        await prisma.exchangeRate.upsert({
          where:  { bankId_currencyCode_rateDate: { bankId: bank.id, currencyCode: cur.code, rateDate: today } },
          update: {},
          create: { bankId: bank.id, currencyCode: cur.code, buyingRate: buy, sellingRate: sell, midRate: mid, spread, rateDate: today, source: 'manual', isVerified: true },
        });
        rateCount++;
      }
    }
    results.rates = rateCount;

    // ── 4. Seed Bank Services ─────────────────────────────────────
    for (const bank of banks) {
      const seed = bank.shortCode.split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0);
      const lcFee   = parseFloat((0.4 + (seed % 10) * 0.06).toFixed(2));
      const loanFee = parseFloat((10  + (seed % 10) * 0.5 ).toFixed(2));

      await prisma.bankService.upsert({
        where:  { id: `lc-${bank.id}` } as any,
        update: {},
        create: { id: `lc-${bank.id}`, bankId: bank.id, serviceType: 'lc_issuance', feeValue: lcFee, feeUnit: 'percent', description: 'LC issuance fee', effectiveDate: new Date('2024-01-01') },
      }).catch(() => {});

      await prisma.bankService.upsert({
        where:  { id: `loan-${bank.id}` } as any,
        update: {},
        create: { id: `loan-${bank.id}`, bankId: bank.id, serviceType: 'loan_business', feeValue: loanFee, feeUnit: 'percent', description: 'Business loan rate', effectiveDate: new Date('2024-01-01') },
      }).catch(() => {});
    }
    results.services = banks.length * 2;

    // ── 5. Seed ESX Market Prices ─────────────────────────────────
    const equities = await prisma.capitalMarketSecurity.findMany({ where: { instrumentType: 'equity' } });
    for (const sec of equities) {
      const seed  = sec.ticker.split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0);
      const close = parseFloat((100 + (seed % 15) * 20).toFixed(2));
      const open  = parseFloat((close * 0.98).toFixed(2));
      const high  = parseFloat((close * 1.02).toFixed(2));
      const low   = parseFloat((close * 0.97).toFixed(2));
      const changePct = parseFloat(((close - open) / open * 100).toFixed(4));

      await prisma.marketPrice.upsert({
        where:  { securityId_priceDate: { securityId: sec.id, priceDate: today } },
        update: {},
        create: { securityId: sec.id, priceDate: today, openPrice: open, highPrice: high, lowPrice: low, closePrice: close, volume: BigInt(50000 + seed * 1000), turnover: parseFloat((close * 50000).toFixed(2)), changePct },
      });
    }
    results.marketPrices = equities.length;

    return NextResponse.json({
      success: true,
      message: '✅ Database seeded successfully!',
      results,
    });

  } catch (err: any) {
    console.error('Seed error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
