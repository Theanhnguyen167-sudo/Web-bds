'use client';

import { useEffect, useState } from 'react';
import { z } from 'zod';
import { splitBrokerageFee } from '@/lib/packages/commission-rules';
import { getBrokerDeals } from '@/lib/services/broker-state-service';
import type { DealItem } from '@/types/broker-deal';

const receiptSchema = z.object({
  code: z.string().min(1),
  fee: z.number().int().positive().safe(),
  source: z.enum(['platform', 'ctv']),
  assisted: z.boolean(),
  paid: z.boolean(),
});

type Receipt = z.infer<typeof receiptSchema>;
const storageKey = 'hanoi_demo_commissions_v1';
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

function readLedger(): Receipt[] {
  return receiptSchema.array().parse(JSON.parse(localStorage.getItem(storageKey) ?? '[]'));
}

function allocation(row: Receipt) {
  return splitBrokerageFee(row.fee, {
    customerSource: row.source,
    tpkdContributionConfirmed: row.assisted,
  });
}

export function CommissionDemo() {
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [rows, setRows] = useState<Receipt[]>([]);
  const [code, setCode] = useState('DEMO-001');
  const [fee, setFee] = useState('100000000');
  const [source, setSource] = useState<Receipt['source']>('platform');
  const [assisted, setAssisted] = useState(true);
  const [error, setError] = useState('');
  const current = rows.find(row => row.code === code);
  const draft = receiptSchema.safeParse({ code, fee: Number(fee), source, assisted, paid: false });
  const preview = draft.success ? allocation(draft.data) : null;

  useEffect(() => {
    function refresh() {
      try {
        setRows(readLedger());
        setDeals(getBrokerDeals());
      } catch {
        setError('Không đọc được sổ demo. Hãy kiểm tra bộ nhớ trình duyệt.');
      }
    }
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function choose(id: string) {
    const estimate = deals.find(deal => deal.dealCode === id)?.commissionEstimate;
    const saved = rows.find(row => row.code === id);
    setCode(id);
    setFee(String(saved?.fee ?? estimate?.totalCommission ?? 100000000));
    setSource(saved?.source ?? estimate?.customerSource ?? 'platform');
    setAssisted(saved?.assisted ?? estimate?.tpkdContributionConfirmed ?? (id === 'DEMO-001'));
    setError('');
  }

  function record() {
    if (!draft.success) return;
    try {
      const ledger = readLedger();
      const existing = ledger.find(row => row.code === code);
      if (existing && !current) {
        setRows(ledger);
        setError('Giao dịch đã được ghi sổ. Vui lòng kiểm tra lại.');
        return;
      }
      const updated = existing
        ? ledger.map(row => row.code === code ? { ...row, paid: true } : row)
        : [draft.data, ...ledger];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setRows(updated);
      setError('');
    } catch {
      setError('Không lưu được giao dịch. Kiểm tra bộ nhớ trình duyệt và thử lại.');
    }
  }

  return (
    <section id="demo" className="scroll-mt-24 rounded-2xl border bg-white p-5 text-sm text-slate-900">
      <h2 className="text-xl font-bold">Demo thanh toán phí môi giới</h2>
      <p className="mb-4 text-slate-600">Mô phỏng trên trình duyệt này. Không chuyển tiền thật.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Giao dịch
          <select className="mt-1 block w-full rounded-lg border p-3" value={code} onChange={e => choose(e.target.value)}>
            <option>DEMO-001</option>
            {deals.map(deal => <option key={deal.id}>{deal.dealCode}</option>)}
          </select>
        </label>
        <label>Phí môi giới thực thu (đồng)
          <input className="mt-1 block w-full rounded-lg border p-3" type="number" min="1" step="1"
            disabled={!!current} value={fee} onChange={e => setFee(e.target.value)} />
        </label>
        <label>Nguồn khách
          <select className="mt-1 block w-full rounded-lg border p-3" disabled={!!current} value={source}
            onChange={e => setSource(e.target.value === 'ctv' ? 'ctv' : 'platform')}>
            <option value="platform">Nền tảng cung cấp</option>
            <option value="ctv">CTV giới thiệu</option>
          </select>
        </label>
        <label className="flex items-center gap-2 py-3">
          <input type="checkbox" className="h-5 w-5" disabled={!!current} checked={assisted}
            onChange={e => setAssisted(e.target.checked)} />
          Đã xác nhận đóng góp của TPKD
        </label>
      </div>
      <div aria-live="polite" className="my-4">
        {preview ? <div className="grid gap-3 rounded-xl bg-slate-100 p-4 sm:grid-cols-3">
          {([['Sàn', preview.rates.platform, preview.platformFee], ['CTV', preview.rates.ctv, preview.ctvCommission],
            ['TPKD', preview.rates.tpkd, preview.tpkdCommission]] as const).map(([name, rate, amount]) =>
            <div key={name}>{name} ({rate}%)<strong className="block text-lg">{money.format(amount)}</strong></div>)}
        </div> : 'Nhập phí nguyên đồng lớn hơn 0.'}
      </div>
      <button type="button" disabled={!preview || current?.paid} onClick={record}
        className="rounded-lg bg-[#1a2744] px-4 py-3 font-bold text-white disabled:opacity-60">
        {current?.paid ? 'Đã chi trả mô phỏng' : current ? 'Xác nhận chi trả mô phỏng' : 'Mô phỏng nhận phí và ghi sổ'}
      </button>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      <h3 className="mt-5 font-bold">Sổ hoa hồng demo</h3>
      <div aria-live="polite">
        {!rows.length && <p>Chưa ghi nhận phí môi giới.</p>}
        {rows.map(row => {
          const split = allocation(row);
          return <div key={row.code} className="border-t py-3">
            <strong>{row.code} · {money.format(row.fee)} · {row.paid ? 'Đã chi trả' : 'Chờ chi trả'}</strong>
            <p>Sàn {money.format(split.platformFee)} · CTV {money.format(split.ctvCommission)} · TPKD {money.format(split.tpkdCommission)}</p>
          </div>;
        })}
      </div>
    </section>
  );
}
