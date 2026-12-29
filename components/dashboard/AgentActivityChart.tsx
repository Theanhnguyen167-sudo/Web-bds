'use client';

import { useState } from 'react';

const weeks = {
  current: { label: 'Tuần này', contacts: [4, 7, 5, 9, 6, 11, 8], visits: [1, 3, 2, 4, 2, 5, 3] },
  previous: { label: 'Tuần trước', contacts: [3, 5, 4, 6, 8, 7, 5], visits: [1, 2, 1, 3, 3, 2, 2] },
};

export function AgentActivityChart() {
  const [period, setPeriod] = useState<'current' | 'previous'>('current');
  const data = weeks[period];
  return <div className="grid gap-5 xl:grid-cols-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-navy">Nhịp độ công việc</h3><p className="mt-1 text-xs text-slate-500">Khách liên hệ và lượt xem nhà trong tuần</p></div><select aria-label="Tuần hiển thị biểu đồ" value={period} onChange={event => setPeriod(event.target.value as typeof period)} className="min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold"><option value="current">Tuần này</option><option value="previous">Tuần trước</option></select></div>
      <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-orange-500" />Khách liên hệ · {data.contacts.reduce((a, b) => a + b, 0)}</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-700" />Lượt xem nhà · {data.visits.reduce((a, b) => a + b, 0)}</span></div>
      <div role="img" aria-label={`${data.label}. ${data.contacts.map((value, index) => `${index === 6 ? 'Chủ nhật' : 'Thứ ' + (index + 2)}: ${value} khách, ${data.visits[index]} lượt xem`).join('. ')}`} className="relative mt-7 flex h-44 items-end justify-between gap-2 border-b border-slate-200 px-2">
        <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col justify-between"><div className="border-t border-dashed border-slate-100" /><div className="border-t border-dashed border-slate-100" /><div className="border-t border-dashed border-slate-100" /></div>
        {data.contacts.map((value, index) => <div key={index} title={`${value} khách · ${data.visits[index]} lượt xem`} className="relative flex h-full flex-1 items-end justify-center gap-1 sm:gap-2"><div className="w-3 max-w-7 flex-1 rounded-t-md bg-orange-500 transition-all duration-300" style={{ height: `${value / 12 * 100}%` }} /><div className="w-3 max-w-7 flex-1 rounded-t-md bg-blue-700 transition-all duration-300" style={{ height: `${data.visits[index] / 12 * 100}%` }} /><span className="absolute -bottom-6 text-[11px] text-slate-500">{index === 6 ? 'CN' : 'T' + (index + 2)}</span></div>)}
      </div><p className="mt-10 text-xs text-slate-400">Biểu đồ minh họa · Chọn tuần để so sánh hoạt động</p>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
      <h3 className="font-bold text-navy">Khách hàng theo giai đoạn</h3><p className="mt-1 text-xs text-slate-500">24 khách đang được chăm sóc · Minh họa</p>
      <div className="my-6 flex justify-center"><div className="flex h-32 w-32 items-center justify-center rounded-full" style={{ background: 'conic-gradient(#f97316 0 50%, #2563eb 50% 83.333%, #14b8a6 83.333% 100%)' }}><div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white"><strong className="text-3xl text-navy">24</strong><span className="text-xs text-slate-400">khách hàng</span></div></div></div>
      {[['Mới liên hệ', 12, 'bg-orange-500'], ['Đang tư vấn / xem nhà', 8, 'bg-blue-600'], ['Đang thương lượng', 4, 'bg-teal-500']].map(([label, count, color]) => <div key={label} className="flex items-center gap-2 border-t border-slate-100 py-3 text-xs"><span className={`h-2 w-2 rounded-full ${color}`} /><span className="flex-1 text-slate-600">{label}</span><strong className="text-navy">{count}</strong></div>)}
    </section>
  </div>;
}
