"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, GraduationCap, Briefcase, Dumbbell, Wallet, CalendarDays, Target, LogOut } from "lucide-react";
import { db, tables, Row } from "@/lib/core";
import Crud from "./Crud";
import { Dashboard, Finance, Work, Calendar, Habits } from "./Views";

const nav = [["", "Dashboard", Home], ["school", "School", GraduationCap], ["werk", "Werk", Briefcase], ["sport", "Sport", Dumbbell], ["geld", "Geld", Wallet], ["agenda", "Agenda", CalendarDays], ["doelen", "Doelen", Target]] as const;
const pages: Record<string, string[]> = { school: ["tasks", "projects", "subjects"], werk: ["work_shifts", "salary_settings"], sport: ["workouts", "exercises"], geld: ["transactions", "budgets", "subscriptions", "goals"], agenda: ["calendar_events"], doelen: ["goals", "habits"] };

export default function App() {
  const page = usePathname().slice(1);
  const [user, setUser] = useState<string | null>();
  const [data, setData] = useState<Record<string, Row[]>>();
  const [msg, setMsg] = useState(""), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [, tick] = useState(0);

  useEffect(() => {
    if (!db) return;
    const { data: sub } = db.auth.onAuthStateChange((_, s) => setUser(s?.user.id ?? null));
    const timer = setInterval(() => tick(n => n + 1), 1000);
    return () => { sub.subscription.unsubscribe(); clearInterval(timer); };
  }, []);
  const reload = useCallback(async () => {
    const names = [...Object.keys(tables), "habit_logs"];
    const res = await Promise.all(names.map(n => db!.from(n).select("*").order("id").limit(1000)));
    const bad = res.find(r => r.error);
    if (bad) return setMsg(`Laden mislukt: ${bad.error!.message}. Is schema.sql uitgevoerd?`);
    setMsg(""); setData(Object.fromEntries(names.map((n, i) => [n, res[i].data!])));
  }, []);
  useEffect(() => { setData(undefined); if (user) reload(); }, [user, reload]);

  if (!db) return <main className="p-6">Supabase is nog niet ingesteld. Kopieer <code>.env.example</code> naar <code>.env.local</code>, vul beide waarden in en herstart de app.</main>;
  if (user === undefined) return <p className="p-6">Laden…</p>;
  const auth = async (signup: boolean) => {
    const c = { email, password: pw };
    const { data, error } = signup ? await db!.auth.signUp(c) : await db!.auth.signInWithPassword(c);
    setMsg(error?.message ?? (signup && !data.session ? "Bevestig je account via de e-mail." : ""));
  };
  if (!user) return <form className="card max-w-sm mx-auto mt-24 space-y-3" onSubmit={e => { e.preventDefault(); auth(false); }}><h1 className="text-2xl font-semibold">LifeOS</h1>
    <input className="input" type="email" required placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} />
    <input className="input" type="password" required minLength={8} placeholder="Wachtwoord (min. 8 tekens)" value={pw} onChange={e => setPw(e.target.value)} />
    <button className="btn">Inloggen</button> <button type="button" className="btn-quiet" onClick={e => e.currentTarget.form!.reportValidity() && auth(true)}>Account maken</button>{msg && <p role="alert">{msg}</p>}</form>;

  const views = data && { data, reload };
  return <div className="md:flex min-h-screen">
    <nav className="flex md:flex-col gap-1 p-2 md:w-52 overflow-x-auto border-line border-b md:border-r">
      {nav.map(([p, l, Icon]) => <Link key={p} href={`/${p}`} className={`flex gap-2 items-center rounded px-3 py-2 ${p === page ? "bg-card text-accent" : "text-slate-400"}`}><Icon size={18} />{l}</Link>)}
      <button className="flex gap-2 items-center px-3 py-2 text-slate-400" onClick={() => db!.auth.signOut()}><LogOut size={18} />Uitloggen</button>
    </nav>
    <main className="flex-1 min-w-0 p-4 space-y-4 max-w-6xl">
      {msg && <p role="alert" className="text-red-400">{msg}</p>}
      {!views ? !msg && <p>Gegevens laden…</p> : <>
        {page === "" && <Dashboard {...views} />}
        {page === "werk" && <Work {...views} />}
        {page === "geld" && <Finance {...views} />}
        {page === "agenda" && <Calendar {...views} />}
        {page === "doelen" && <Habits {...views} />}
        {pages[page]?.map(t => <Crud key={page + t} table={t} {...views} />)}
      </>}
    </main>
  </div>;
}
