import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const db = url && key ? createClient(url, key) : null;
export type Row = Record<string, any>;
export type Field = { k: string; l: string; t?: "text"|"number"|"date"|"time"|"select"|"ref"; o?: string[]; ref?: string; req?: boolean; d?: string };
const f = (k: string, l: string, x: Partial<Field> = {}): Field => ({ k, l, ...x });
const sel = (k: string, l: string, o: string[]) => f(k, l, { t: "select", o, d: o[0] });
const num = (k: string, l: string, x: Partial<Field> = {}) => f(k, l, { t: "number", ...x });
const date = (k = "date", l = "Datum", req = true) => f(k, l, { t: "date", req });
const ref = (k: string, l: string, r: string) => f(k, l, { t: "ref", ref: r });
const name = f("name", "Naam", { req: true });
const notes = f("notes", "Notities");

export const tables: Record<string, { title: string; fields: Field[] }> = {
  tasks: { title: "Opdrachten", fields: [f("title","Titel",{req:true}), ref("subject_id","Vak","subjects"), ref("project_id","Project","projects"), date("deadline","Deadline",false), sel("priority","Prioriteit",["normaal","hoog","laag"]), sel("status","Status",["openstaand","bezig","afgerond"]), num("progress","Voortgang %",{d:"0"}), notes] },
  subjects: { title: "Vakken", fields: [name] },
  projects: { title: "Projecten", fields: [name, ref("subject_id","Vak","subjects"), notes] },
  work_shifts: { title: "Diensten", fields: [date(), f("start_time","Begin",{t:"time",req:true}), f("end_time","Einde",{t:"time",req:true}), num("break_minutes","Pauze (min)",{d:"0"}), num("supplement_pct","Toeslag %",{d:"0"}), notes] },
  salary_settings: { title: "Salarisinstellingen (één regel)", fields: [num("hourly_rate","Uurloon €",{req:true}), num("holiday_pct","Vakantiegeld %",{d:"8",req:true})] },
  workouts: { title: "Workouts en rustdagen", fields: [date(), name, sel("type","Soort",["training","rustdag"]), sel("done","Status",["gepland","voltooid"]), notes] },
  exercises: { title: "Oefeningen", fields: [ref("workout_id","Workout","workouts"), name, num("sets","Sets"), num("reps","Herhalingen"), num("weight_kg","Gewicht (kg)")] },
  transactions: { title: "Transacties", fields: [date(), f("description","Omschrijving",{req:true}), sel("type","Soort",["uitgave","inkomst"]), f("category","Categorie"), num("amount","Bedrag €",{req:true})] },
  budgets: { title: "Maandbudget", fields: [date("month","Maand (kies een dag)"), num("amount","Budget €",{req:true})] },
  subscriptions: { title: "Abonnementen en vaste lasten", fields: [name, num("amount","Bedrag €",{req:true}), sel("period","Per",["maand","jaar"])] },
  calendar_events: { title: "Afspraken en herinneringen", fields: [date(), f("time","Tijd",{t:"time"}), f("title","Titel",{req:true}), sel("category","Soort",["persoonlijk","school","werk","sport","herinnering"]), notes] },
  goals: { title: "Doelen en spaardoelen", fields: [name, num("current","Huidig",{d:"0"}), num("target","Doel",{req:true}), f("unit","Eenheid"), sel("category","Soort",["persoonlijk","sparen","sport","school"])] },
  habits: { title: "Gewoontes", fields: [name] },
};

export const day = (d = new Date()) => d.toLocaleDateString("sv-SE");
export const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return day(d); };
export const euro = (n: number) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(n);
export function hours(s: Row) {
  const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  const span = (min(s.end_time) - min(s.start_time) + 1440) % 1440; // nachtdienst telt door
  return Math.max(0, span - (s.break_minutes || 0)) / 60;
}
export const pay = (shifts: Row[], rate: number) => shifts.reduce((a, s) => a + hours(s) * rate * (1 + (s.supplement_pct || 0) / 100), 0);
