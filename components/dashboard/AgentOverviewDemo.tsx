'use client';

import { AgentActivityChart } from './AgentActivityChart';
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock, Home, MessageCircle, Phone, Users } from 'lucide-react';

import { MOCK_ROLE_FINANCIAL_SUMMARIES, MOCK_FINANCIAL_TRANSACTIONS } from '@/lib/data/mock-finance-data';
import { formatCurrencyVND } from '@/lib/utils';

interface Props {
  onNavigate: (tab: 'clients' | 'appointments' | 'listings' | 'contracts' | 'finances' | 'saved' | 'notifications' | 'packages' | 'agency-team' | 'buyer-requests') => void;
}

export function AgentOverviewDemo({ onNavigate }: Props) {
  const summary = MOCK_ROLE_FINANCIAL_SUMMARIES.agent;
  const commissions = MOCK_FINANCIAL_TRANSACTIONS.filter(tx => tx.category === 'broker_commission');
  const metrics = [
    { label: 'Khách liên hệ hôm nay', value: '8', note: '3 khách đang chờ phản hồi', icon: Users, tab: 'clients' as const },
    { label: 'Lịch xem nhà hôm nay', value: '3', note: 'Lịch tiếp theo lúc 14:30', icon: CalendarDays, tab: 'appointments' as const },
    { label: 'Tin đang hiển thị', value: '12', note: '2 tin cần cập nhật thông tin', icon: Home, tab: 'listings' as const },
    { label: 'Giao dịch đang theo dõi', value: '4', note: '1 hồ sơ chờ bổ sung', icon: CheckCircle2, tab: 'contracts' as const },
  ];
  return <section className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-2xl font-extrabold text-navy">Tổng quan công việc</h2><p className="mt-2 text-sm text-text-muted">Ưu tiên hôm nay, lịch hẹn và khách hàng cần bạn chăm sóc.</p></div>
      <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-600">Bản thiết kế thử · Dữ liệu minh họa</span>
    </div>
    <section className="overflow-hidden rounded-2xl bg-[#192945] text-white">
      <div className="flex items-center justify-between px-5 py-3">
        <h3 className="font-bold">Hoa hồng môi giới</h3>
        <button onClick={() => onNavigate('finances')} className="min-h-11 text-sm font-bold text-orange-300">Tiền & thanh toán →</button>
      </div>
      <div className="grid grid-cols-2 gap-px bg-white/10 xl:grid-cols-4">
        {[
          {label:'Đã nhận', amount:summary.brokerReceived, color:'text-emerald-300'},
          {label:'Đã duyệt, chờ trả', amount:summary.brokerApprovedPending, color:'text-orange-300'},
          {label:'Chờ đối soát', amount:summary.brokerReconciling, color:'text-sky-300'},
          {label:'Dự kiến', amount:summary.brokerExpected, color:'text-white'}
        ].map(item => <button key={item.label} onClick={() => onNavigate('finances')} className="bg-[#213454] p-4 text-left hover:bg-[#294165]">
          <span className="block text-xs text-slate-200">{item.label}</span>
          <strong className={'mt-2 block text-base xl:text-xl ' + item.color}>{item.amount == null ? '—' : formatCurrencyVND(item.amount)}</strong>
        </button>)}
      </div>
    </section>
    <div className="grid gap-4 xl:grid-cols-3">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
        <h3 className="mb-3 font-bold">Hoa hồng theo hợp đồng</h3>
        {commissions.map(tx => <button key={tx.id} onClick={() => onNavigate('finances')} className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-3 text-left text-sm">
          <span className="min-w-0 flex-1 basis-40"><b>{tx.contractCode}</b><span className="block truncate text-xs text-slate-500">{tx.listingTitle}</span></span>
          <span className="text-xs text-slate-600">{tx.statusLabel}</span>
          <span className="text-right"><b className="block text-emerald-700">{formatCurrencyVND(tx.netAmount)}</b><span className="text-xs text-slate-500">Trước khấu trừ {formatCurrencyVND(tx.grossAmount)}</span></span>
        </button>)}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 font-bold">Quản lý nhanh</h3>
        {([['buyer-requests','Nhu cầu mua'],['saved','Giỏ nhà'],['packages','Gói hội viên'],['agency-team','Đội ngũ môi giới'],['notifications','Thông báo']] as const).map(([id,label]) => <button key={id} onClick={() => onNavigate(id)} className="flex min-h-11 w-full items-center justify-between border-t border-slate-100 text-sm font-medium hover:text-orange-600">{label}<ArrowUpRight size={15}/></button>)}
      </section>
    </div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map(({ label, value, note, icon: Icon, tab }, index) => <button key={label} onClick={() => onNavigate(tab)} className={`rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-orange-500 ${['border-orange-200 bg-orange-50', 'border-blue-200 bg-blue-50', 'border-teal-200 bg-teal-50', 'border-violet-200 bg-violet-50'][index]}`}>
        <div className="mb-4 flex items-center justify-between"><span className={`rounded-xl bg-white/80 p-2 ${['text-orange-600', 'text-blue-600', 'text-teal-600', 'text-violet-600'][index]}`}><Icon size={20} /></span><ArrowUpRight size={16} className="text-slate-400" /></div>
        <p className="text-3xl font-extrabold text-navy">{value}</p><p className="mt-2 text-sm font-semibold text-navy">{label}</p><p className="mt-2 text-xs leading-5 text-text-muted">{note}</p>
      </button>)}
    </div>

    <div className="grid gap-5 xl:grid-cols-5">
      <div className="rounded-2xl border border-border bg-white p-5 shadow-sm xl:col-span-3">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-navy">Lịch xem nhà hôm nay</h3><button onClick={() => onNavigate('appointments')} className="min-h-11 text-sm font-semibold text-orange-500">Xem tất cả →</button></div>
        {[
          { time: '09:00', name: 'Anh Minh · 2 khách', address: 'Căn hộ tại Cầu Giấy', status: 'Đã hoàn thành' },
          { time: '14:30', name: 'Chị Hương · 1 khách', address: 'Nhà phố tại Đống Đa', status: 'Đã xác nhận' },
          { time: '16:00', name: 'Anh Tuấn · 2 khách', address: 'Căn hộ tại Tây Hồ', status: 'Chờ xác nhận' },
        ].map((item, index) => <button key={item.time} onClick={() => onNavigate('appointments')} className={`mb-3 flex w-full gap-3 rounded-xl border p-3 text-left ${index === 1 ? 'border-orange-200 bg-orange-50' : 'border-slate-100'}`}>
          <span className="pt-1 text-sm font-bold text-navy">{item.time}</span><span className="flex-1 border-l border-slate-200 pl-3"><span className="block text-sm font-bold text-navy">{item.name}</span><span className="mt-1 block text-xs text-text-muted">{item.address}</span><span className={`mt-2 inline-block rounded-md px-2 py-1 text-[11px] font-medium ${index === 2 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{item.status}</span></span>
        </button>)}
      </div>
      <div className="rounded-2xl border border-border bg-white p-5 shadow-sm xl:col-span-2">
        <h3 className="mb-2 font-bold text-navy">Việc cần ưu tiên</h3><p className="mb-5 text-xs text-text-muted">Xử lý trước để không bỏ lỡ khách hàng.</p>
        {[
          { icon: MessageCircle, title: 'Phản hồi 3 khách mới', note: 'Khách đang chờ tư vấn căn phù hợp', tab: 'clients' as const },
          { icon: Clock, title: 'Xác nhận lịch lúc 16:00', note: 'Kiểm tra lại thời gian với khách', tab: 'appointments' as const },
          { icon: Home, title: 'Cập nhật 2 tin đăng', note: 'Bổ sung ảnh và tình trạng căn', tab: 'listings' as const },
        ].map(({ icon: Icon, title, note, tab }) => <button key={title} onClick={() => onNavigate(tab)} className="flex w-full gap-3 border-b border-slate-100 py-4 text-left last:border-0"><Icon size={18} className="mt-1 shrink-0 text-orange-500" /><span className="flex-1"><span className="block text-sm font-semibold text-navy">{title}</span><span className="mt-1 block text-xs leading-5 text-text-muted">{note}</span></span><ArrowUpRight size={15} className="text-slate-400" /></button>)}
      </div>
    </div>
    <AgentActivityChart />
    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3"><h3 className="font-bold text-navy">Khách liên hệ gần đây</h3><button onClick={() => onNavigate('clients')} className="min-h-11 text-sm font-semibold text-orange-500">Xem khách hàng →</button></div>
      {[
        { name: 'Chị Lan', initials: 'L', need: 'Tìm chung cư Cầu Giấy · 3–4 tỷ', time: '10 phút trước' },
        { name: 'Anh Hoàng', initials: 'H', need: 'Quan tâm nhà phố Đống Đa · 6–8 tỷ', time: '35 phút trước' },
        { name: 'Chị Mai', initials: 'M', need: 'Tìm căn hộ Tây Hồ · 2 phòng ngủ', time: '1 giờ trước' },
      ].map(item => <button key={item.name} onClick={() => onNavigate('clients')} className="flex w-full items-center gap-3 border-t border-slate-100 py-4 text-left"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 font-bold text-orange-500">{item.initials}</span><span className="min-w-0 flex-1"><span className="text-sm font-bold text-navy">{item.name}</span><span className="mt-1 block text-xs leading-5 text-text-muted">{item.need}</span><span className="mt-1 block text-[11px] text-slate-400">{item.time}</span></span><span className="hidden rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-700 sm:block">Chờ phản hồi</span><Phone size={16} className="shrink-0 text-orange-500" /></button>)}
    </div>
  </section>;
}
