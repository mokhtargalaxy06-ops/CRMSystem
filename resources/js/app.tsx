import React, { FormEvent, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, NavLink, Route, BrowserRouter as Router, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DndContext, DragEndEvent, useDraggable, useDroppable } from '@dnd-kit/core';
import axios from 'axios';
import { create } from 'zustand';
import { BarChart3, Briefcase, KanbanSquare, LogOut, Plus, Search, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import '../css/app.css';

type User = { id: number; name: string; email: string; roles?: { name: string }[] };
type Company = { id: number; name: string };
type Lead = { id: number; name: string; first_name: string; last_name: string; email?: string; phone?: string; source?: string; status: string; score: number; estimated_value: string; company?: Company };
type Contact = { id: number; name: string; first_name: string; last_name: string; email?: string; phone?: string; title?: string; company?: Company; lead?: Lead };
type Deal = { id: number; name: string; stage: string; value: string; probability: number; expected_close_date?: string; company?: Company; contact?: Contact };
type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number };

const stages = ['prospect', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];
const statusOptions = ['new', 'contacted', 'qualified', 'proposal', 'lost', 'converted'];
const stageLabels: Record<string, string> = {
  prospect: 'Prospect',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
};

const api = axios.create({ baseURL: '/api', headers: { Accept: 'application/json' } });

type AuthStore = {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  clear: () => void;
};

const useAuth = create<AuthStore>((set) => ({
  token: localStorage.getItem('crm_token'),
  user: JSON.parse(localStorage.getItem('crm_user') || 'null'),
  setAuth: (token, user) => {
    localStorage.setItem('crm_token', token);
    localStorage.setItem('crm_user', JSON.stringify(user));
    set({ token, user });
  },
  clear: () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    set({ token: null, user: null });
  },
}));

api.interceptors.request.use((config) => {
  const token = useAuth.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function money(value: string | number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

function Login() {
  const setAuth = useAuth((state) => state.setAuth);
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: 'admin@example.com', password: 'password', password_confirmation: 'password' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const url = mode === 'login' ? '/login' : '/register';
      const { data } = await api.post(url, { ...form, device_name: 'crm-spa' });
      setAuth(data.token, data.user);
      navigate('/');
    } catch (exception: any) {
      setError(exception.response?.data?.message || 'Unable to sign in.');
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1fr_420px]">
        <section>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">Customer operations</p>
          <h1 className="mt-4 text-5xl font-semibold leading-tight md:text-6xl">CRM System</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-300">A focused workspace for sales teams to qualify leads, manage contacts, move deals, send follow-ups, and read the pipeline without hunting through spreadsheets.</p>
          <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {['Lead scoring', 'Kanban pipeline', 'Revenue forecast'].map((item) => <div className="rounded-lg border border-white/10 bg-white/5 p-4 text-sm text-zinc-200" key={item}>{item}</div>)}
          </div>
        </section>
        <form onSubmit={submit} className="rounded-lg border border-white/10 bg-white p-6 text-zinc-950 shadow-2xl">
          <div className="mb-5 flex rounded-md bg-zinc-100 p-1 text-sm font-medium">
            <button type="button" onClick={() => setMode('login')} className={classNames('flex-1 rounded px-3 py-2', mode === 'login' && 'bg-white shadow')}>Login</button>
            <button type="button" onClick={() => setMode('register')} className={classNames('flex-1 rounded px-3 py-2', mode === 'register' && 'bg-white shadow')}>Register</button>
          </div>
          {mode === 'register' && <Input label="Name" value={form.name} onChange={(name) => setForm({ ...form, name })} />}
          <Input label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
          <Input label="Password" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
          {mode === 'register' && <Input label="Confirm password" type="password" value={form.password_confirmation} onChange={(password_confirmation) => setForm({ ...form, password_confirmation })} />}
          {error && <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button className="mt-2 w-full rounded-md bg-zinc-950 px-4 py-3 font-semibold text-white">Continue</button>
          <p className="mt-4 text-sm text-zinc-500">Seeded demo: admin@example.com / password</p>
        </form>
      </div>
    </main>
  );
}

function Shell() {
  const { user, clear } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logout = async () => {
    try { await api.post('/logout'); } finally {
      clear();
      queryClient.clear();
      navigate('/login');
    }
  };
  const nav = [
    ['/', 'Dashboard', BarChart3],
    ['/leads', 'Leads', Briefcase],
    ['/contacts', 'Contacts', Users],
    ['/pipeline', 'Pipeline', KanbanSquare],
  ] as const;

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-950">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-zinc-200 bg-white lg:block">
        <div className="flex h-16 items-center border-b border-zinc-200 px-5 text-xl font-semibold">CRM System</div>
        <nav className="space-y-1 p-3">
          {nav.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className={({ isActive }) => classNames('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-zinc-950 text-white' : 'text-zinc-600 hover:bg-zinc-100')}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur md:px-8">
          <div className="flex gap-2 lg:hidden">{nav.map(([to, label]) => <NavLink key={to} to={to} className="rounded px-2 py-1 text-sm">{label}</NavLink>)}</div>
          <div className="hidden text-sm text-zinc-500 lg:block">Sales workspace</div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-zinc-600 sm:block">{user?.name}</span>
            <button onClick={logout} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-white hover:bg-zinc-50" title="Logout"><LogOut size={17} /></button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/pipeline" element={<Pipeline />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: async () => (await api.get('/dashboard')).data });
  if (isLoading) return <Loading />;
  const metrics = data.metrics;
  const leadStatus = Object.entries(data.lead_statuses).map(([name, value]) => ({ name, value }));
  return (
    <div className="space-y-6">
      <PageTitle title="Dashboard" action="Live CRM metrics" />
      <div className="grid gap-4 md:grid-cols-4">
        <Metric label="Total leads" value={metrics.total_leads} />
        <Metric label="Conversion rate" value={`${metrics.conversion_rate}%`} />
        <Metric label="Pipeline value" value={money(metrics.pipeline_value)} />
        <Metric label="Revenue forecast" value={money(metrics.revenue_forecast)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Pipeline value by stage">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={data.pipeline}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="stage" tickFormatter={(stage) => stageLabels[stage] || stage} />
              <YAxis tickFormatter={(value) => `$${Number(value) / 1000}k`} />
              <Tooltip formatter={(value) => money(Number(value))} />
              <Bar dataKey="value" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Lead status mix">
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie data={leadStatus} dataKey="value" nameKey="name" innerRadius={72} outerRadius={112} paddingAngle={3}>
                {leadStatus.map((_, index) => <Cell key={index} fill={['#0f766e', '#4f46e5', '#ca8a04', '#dc2626', '#52525b'][index % 5]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}

function Leads() {
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['leads', search], queryFn: async () => (await api.get<Paginated<Lead>>('/leads', { params: { search } })).data });
  const createLead = useMutation({
    mutationFn: (payload: any) => api.post('/leads', payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['leads'] }); setFormOpen(false); },
  });
  return (
    <Records title="Leads" search={search} setSearch={setSearch} onCreate={() => setFormOpen(true)}>
      {formOpen && <LeadForm onCancel={() => setFormOpen(false)} onSubmit={(payload) => createLead.mutate(payload)} />}
      {isLoading ? <Loading /> : <DataTable rows={data?.data || []} columns={['Name', 'Email', 'Status', 'Score', 'Value']} render={(lead) => [lead.name, lead.email || '-', lead.status, lead.score, money(lead.estimated_value)]} />}
    </Records>
  );
}

function Contacts() {
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['contacts', search], queryFn: async () => (await api.get<Paginated<Contact>>('/contacts', { params: { search } })).data });
  const createContact = useMutation({
    mutationFn: (payload: any) => api.post('/contacts', payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['contacts'] }); setFormOpen(false); },
  });
  return (
    <Records title="Contacts" search={search} setSearch={setSearch} onCreate={() => setFormOpen(true)}>
      {formOpen && <ContactForm onCancel={() => setFormOpen(false)} onSubmit={(payload) => createContact.mutate(payload)} />}
      {isLoading ? <Loading /> : <DataTable rows={data?.data || []} columns={['Name', 'Email', 'Title', 'Company', 'Phone']} render={(contact) => [contact.name, contact.email || '-', contact.title || '-', contact.company?.name || '-', contact.phone || '-']} />}
    </Records>
  );
}

function Pipeline() {
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['deals', view], queryFn: async () => (await api.get(view === 'kanban' ? '/deals?kanban=1' : '/deals')).data });
  const moveDeal = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) => api.patch(`/deals/${id}/move`, { stage }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['deals'] }),
  });
  const onDragEnd = (event: DragEndEvent) => {
    const id = Number(event.active.id);
    const stage = String(event.over?.id || '');
    if (id && stages.includes(stage)) moveDeal.mutate({ id, stage });
  };
  const listRows = data?.data || [];
  return (
    <div className="space-y-6">
      <PageTitle title="Pipeline" action={<Segmented value={view} onChange={setView} />} />
      {isLoading ? <Loading /> : view === 'kanban' ? (
        <DndContext onDragEnd={onDragEnd}>
          <div className="grid gap-4 xl:grid-cols-6">
            {stages.map((stage) => <PipelineColumn key={stage} stage={stage} deals={data.stages[stage] || []} />)}
          </div>
        </DndContext>
      ) : (
        <Panel title="Deals">
          <DataTable rows={listRows} columns={['Deal', 'Stage', 'Value', 'Probability', 'Close date']} render={(deal: Deal) => [deal.name, stageLabels[deal.stage], money(deal.value), `${deal.probability}%`, deal.expected_close_date || '-']} />
        </Panel>
      )}
    </div>
  );
}

function PipelineColumn({ stage, deals }: { stage: string; deals: Deal[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = useMemo(() => deals.reduce((sum, deal) => sum + Number(deal.value), 0), [deals]);
  return (
    <section ref={setNodeRef} className={classNames('min-h-[460px] rounded-lg border border-zinc-200 bg-white p-3', isOver && 'ring-2 ring-teal-600')}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{stageLabels[stage]}</h2>
        <span className="rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-600">{money(total)}</span>
      </div>
      <div className="space-y-3">
        {deals.map((deal) => <DealCard key={deal.id} deal={deal} />)}
      </div>
    </section>
  );
}

function DealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: deal.id });
  return (
    <article ref={setNodeRef} {...listeners} {...attributes} style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined }} className="cursor-grab rounded-md border border-zinc-200 bg-zinc-50 p-3 shadow-sm active:cursor-grabbing">
      <h3 className="text-sm font-semibold">{deal.name}</h3>
      <p className="mt-2 text-sm text-zinc-500">{money(deal.value)} · {deal.probability}%</p>
      <p className="mt-1 truncate text-xs text-zinc-500">{deal.company?.name || 'No company'}</p>
    </article>
  );
}

function LeadForm({ onSubmit, onCancel }: { onSubmit: (payload: any) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', source: 'website', status: 'new', score: 50, estimated_value: 0 });
  return <FormPanel onCancel={onCancel} onSubmit={() => onSubmit(form)} title="New lead">
    <Input label="First name" value={form.first_name} onChange={(first_name) => setForm({ ...form, first_name })} />
    <Input label="Last name" value={form.last_name} onChange={(last_name) => setForm({ ...form, last_name })} />
    <Input label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
    <Input label="Phone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
    <Select label="Status" value={form.status} options={statusOptions} onChange={(status) => setForm({ ...form, status })} />
    <Input label="Score" type="number" value={String(form.score)} onChange={(score) => setForm({ ...form, score: Number(score) })} />
    <Input label="Estimated value" type="number" value={String(form.estimated_value)} onChange={(estimated_value) => setForm({ ...form, estimated_value: Number(estimated_value) })} />
  </FormPanel>;
}

function ContactForm({ onSubmit, onCancel }: { onSubmit: (payload: any) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', title: '' });
  return <FormPanel onCancel={onCancel} onSubmit={() => onSubmit(form)} title="New contact">
    <Input label="First name" value={form.first_name} onChange={(first_name) => setForm({ ...form, first_name })} />
    <Input label="Last name" value={form.last_name} onChange={(last_name) => setForm({ ...form, last_name })} />
    <Input label="Email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
    <Input label="Phone" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
    <Input label="Title" value={form.title} onChange={(title) => setForm({ ...form, title })} />
  </FormPanel>;
}

function Records({ title, search, setSearch, onCreate, children }: { title: string; search: string; setSearch: (value: string) => void; onCreate: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <PageTitle title={title} action={<button onClick={onCreate} className="inline-flex items-center gap-2 rounded-md bg-zinc-950 px-4 py-2 text-sm font-semibold text-white"><Plus size={16} /> New</button>} />
      <div className="flex max-w-md items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2">
        <Search size={17} className="text-zinc-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" className="w-full border-0 bg-transparent text-sm outline-none" />
      </div>
      {children}
    </div>
  );
}

function DataTable<T extends { id: number }>({ rows, columns, render }: { rows: T[]; columns: string[]; render: (row: T) => React.ReactNode[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50">{columns.map((column) => <th key={column} className="px-4 py-3 text-left font-semibold text-zinc-600">{column}</th>)}</thead>
          <tbody className="divide-y divide-zinc-100">{rows.map((row) => <tr key={row.id} className="hover:bg-zinc-50">{render(row).map((cell, index) => <td key={index} className="whitespace-nowrap px-4 py-3">{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {!rows.length && <p className="p-6 text-sm text-zinc-500">No records found.</p>}
    </div>
  );
}

function PageTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold tracking-normal">{title}</h1><div>{action}</div></div>;
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-lg border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-500">{label}</p><p className="mt-3 text-2xl font-semibold">{value}</p></div>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-lg border border-zinc-200 bg-white p-5"><h2 className="mb-4 text-base font-semibold">{title}</h2>{children}</section>;
}

function Input({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="mb-3 block text-sm font-medium text-zinc-700">{label}<input required={['First name', 'Last name', 'Email', 'Password'].includes(label)} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10" /></label>;
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="mb-3 block text-sm font-medium text-zinc-700">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-teal-700">{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}

function FormPanel({ title, children, onSubmit, onCancel }: { title: string; children: React.ReactNode; onSubmit: () => void; onCancel: () => void }) {
  return <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="rounded-lg border border-zinc-200 bg-white p-5"><h2 className="mb-4 font-semibold">{title}</h2><div className="grid gap-x-4 md:grid-cols-2">{children}</div><div className="mt-2 flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-md border border-zinc-200 px-4 py-2 text-sm">Cancel</button><button className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Save</button></div></form>;
}

function Segmented({ value, onChange }: { value: 'kanban' | 'list'; onChange: (value: 'kanban' | 'list') => void }) {
  return <div className="rounded-md bg-zinc-200 p-1"><button onClick={() => onChange('kanban')} className={classNames('rounded px-3 py-2 text-sm font-medium', value === 'kanban' && 'bg-white shadow')}>Kanban</button><button onClick={() => onChange('list')} className={classNames('rounded px-3 py-2 text-sm font-medium', value === 'list' && 'bg-white shadow')}>List</button></div>;
}

function Loading() {
  return <div className="rounded-lg border border-zinc-200 bg-white p-8 text-sm text-zinc-500">Loading...</div>;
}

function Protected({ children }: { children: React.ReactNode }) {
  const token = useAuth((state) => state.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<Protected><Shell /></Protected>} />
        </Routes>
      </Router>
    </QueryClientProvider>
  );
}

createRoot(document.getElementById('app')!).render(<App />);
