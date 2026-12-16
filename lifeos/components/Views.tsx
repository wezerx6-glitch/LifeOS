"use client";
import { useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { db, Row, day, addDays, euro, hours, pay } from "@/lib/core";

type P = { data: Record<string, Row[]>; reload: () => Promise<void> };
const Stat = ({ l, v, href }: { l: string; v: string; href: string }) => (
  <Link href={href} className="card hover:border-accent transition-colors"><p className="text-sm text-slate-400">{l}</p><p className="text-xl font-semibold">{v}</p></Link>
);
const sum = (r: Row[]) => r.reduce((a, x) => a + +x.amount, 0);
function money(data: P["data"]) {
  const m = day().slice(0, 7), rate = +(data.salary_settings[0]?.hourly_rate ?? 0);
  const tx = data.transactions.filter(t => t.date.startsWith(m));
  const inc = sum(tx.filter(t => t.type === "inkomst")), out = sum(tx.filter(t => t.type === "uitgave"));
  const fixed = data.subscriptions.reduce((a, s) => a + +s.amount / (s.period === "jaar" ? 12 : 1), 0);
  const budget = data.budgets.find(b => b.month.startsWith(m));
  const shifts = data.work_shifts.filter(s => s.date.startsWith(m));
  return { inc, out, fixed, left: budget ? +budget.amount - fixed - out : null, hrs: shifts.reduce((a, s) => a + hours(s), 0), salary: pay(shifts, rate), holiday: pay(shifts, rate) * +(data.salary_settings[0]?.holiday_pct ?? 8) / 100 };
}
function events(d: P["data"]) {
  return [
    ...d.calendar_events.map(e => ({ date: e.date, text: `${e.time?.slice(0, 5) ?? ""} ${e.title}` })),
    ...d.tasks.filter(t => t.deadline && t.status !== "afgerond").map(t => ({ date: t.deadline, text: `Deadline: ${t.title}` })),
    ...d.work_shifts.map(s => ({ date: s.date, text: `Werk ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}` })),
    ...d.workouts.map(w => ({ date: w.date, text: `Sport: ${w.name}` })),
  ].sort((a, b) => (a.date + a.text).localeCompare(b.date + b.text));
}
export function Finance({ data }: P) {
  const x = money(data);
  const chart = [5, 4, 3, 2, 1, 0].map(i => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
    const t = data.transactions.filter(r => r.date.startsWith(day(d).slice(0, 7)));
    return { maand: d.toLocaleDateString("nl-NL", { month: "short" }), Inkomsten: sum(t.filter(r => r.type === "inkomst")), Uitgaven: sum(t.filter(r => r.type === "uitgave")) };
  });
  return <><div className="grid gap-3 sm:grid-cols-3"><Stat href="/geld" l="Inkomsten deze maand" v={euro(x.inc)} /><Stat href="/geld" l="Uitgaven deze maand" v={euro(x.out)} /><Stat href="/geld" l="Beschikbaar na vaste lasten" v={x.left == null ? "Stel een budget in" : euro(x.left)} /></div>
    <div className="card h-64"><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="maand" /><YAxis /><Tooltip contentStyle={{ background: "#191f26" }} /><Bar dataKey="Inkomsten" fill="#5cc8b8" /><Bar dataKey="Uitgaven" fill="#e59a6f" /></BarChart></ResponsiveContainer></div></>;
}
export function Work({ data }: P) {
  const x = money(data);
  return <div className="grid gap-3 sm:grid-cols-3"><Stat href="/werk" l="Uren deze maand" v={x.hrs.toFixed(2)} /><Stat href="/werk" l="Geschat brutoloon" v={euro(x.salary)} /><Stat href="/werk" l="Vakantiegeld (schatting)" v={euro(x.holiday)} /></div>;
}
export function Calendar({ data }: P) {
  const [view, setView] = useState("week"), [at, setAt] = useState(day());
  const d = new Date(at + "T12:00");
  const first = view === "dag" ? at : view === "week" ? addDays(at, -((d.getDay() + 6) % 7)) : at.slice(0, 8) + "01";
  const n = view === "dag" ? 1 : view === "week" ? 7 : new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const all = events(data);
  return <section className="card"><div className="flex gap-2 mb-3 flex-wrap">{["dag", "week", "maand"].map(v => <button key={v} className={v === view ? "btn" : "btn-quiet"} onClick={() => setView(v)}>{v}</button>)}<input type="date" className="input !w-44" value={at} onChange={e => e.target.value && setAt(e.target.value)} /></div>
    <div className={`grid gap-2 ${view === "dag" ? "" : "sm:grid-cols-4 lg:grid-cols-7"}`}>{Array.from({ length: n }, (_, i) => addDays(first, i)).map(s => <div key={s} className={`border rounded p-2 min-h-20 text-sm ${s === day() ? "border-accent" : "border-line"}`}><p className="text-slate-400">{new Date(s + "T12:00").toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })}</p>{all.filter(e => e.date === s).map((e, i) => <p key={i}>{e.text}</p>)}</div>)}</div></section>;
}
export function Habits({ data, reload }: P) {
  const [error, setError] = useState("");
  const week = [6, 5, 4, 3, 2, 1, 0].map(i => addDays(day(), -i));
  const toggle = async (h: string, date: string, id?: string) => {
    const { error } = id ? await db!.from("habit_logs").delete().eq("id", id) : await db!.from("habit_logs").insert({ habit_id: h, date });
    setError(error?.message ?? ""); await reload();
  };
  return <section className="card"><h2 className="font-semibold mb-2">Afgelopen 7 dagen</h2>{error && <p className="text-red-400">{error}</p>}
    {data.habits.map(h => <div key={h.id} className="flex flex-wrap items-center gap-1 py-1"><span className="w-32">{h.name}</span>{week.map(date => { const log = data.habit_logs.find(l => l.habit_id === h.id && l.date === date); return <button key={date} title={date} aria-pressed={!!log} onClick={() => toggle(h.id, date, log?.id)} className={`w-9 h-9 rounded border border-line text-xs ${log ? "bg-accent text-bg" : ""}`}>{+date.slice(8)}</button>; })}</div>)}
    <p className="text-sm text-slate-400">{data.habits.length ? "Tik op een dag om af te vinken." : "Voeg hieronder je eerste gewoonte toe."}</p></section>;
}
export function Dashboard({ data }: P) {
  const [now] = [new Date()], t = day(), x = money(data);
  const next = events(data).filter(e => e.date >= t);
  const shift = data.work_shifts.filter(s => s.date >= t).sort((a, b) => a.date.localeCompare(b.date))[0];
  const sport = data.workouts.filter(w => w.date >= t && w.done !== "voltooid").sort((a, b) => a.date.localeCompare(b.date))[0];
  return <><header><h1 className="text-2xl font-semibold">{now.getHours() < 12 ? "Goedemorgen" : now.getHours() < 18 ? "Goedemiddag" : "Goedenavond"}</h1><p className="text-slate-400">{now.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })}, {now.toLocaleTimeString("nl-NL")}</p></header>
    <div className="grid gap-3 sm:grid-cols-3"><Stat href="/school" l="Openstaande schooltaken" v={String(data.tasks.filter(r => r.status !== "afgerond").length)} /><Stat href="/werk" l="Volgende dienst" v={shift ? `${shift.date} ${shift.start_time.slice(0, 5)}` : "Niet gepland"} /><Stat href="/sport" l="Volgende training" v={sport ? `${sport.date} ${sport.name}` : "Niet gepland"} /><Stat href="/geld" l="Inkomsten deze maand" v={euro(x.inc)} /><Stat href="/geld" l="Uitgaven deze maand" v={euro(x.out)} /><Stat href="/agenda" l="Vandaag" v={`${next.filter(e => e.date === t).length} items`} /></div>
    <section className="card"><h2 className="font-semibold">Aankomend</h2>{next.slice(0, 6).map((e, i) => <p key={i} className="text-sm py-1">{e.date}: {e.text}</p>)}{!next.length && <p className="text-sm text-slate-400">Je agenda is nog leeg.</p>}</section>
    <section className="card"><Link href="/doelen" className="font-semibold">Doelen</Link>{data.goals.map(g => <label key={g.id} className="block text-sm py-1">{g.name} ({g.current} van {g.target} {g.unit})<progress className="w-full accent-accent" value={g.current} max={g.target} /></label>)}{!data.goals.length && <p className="text-sm text-slate-400">Nog geen doelen ingesteld.</p>}</section></>;
}
