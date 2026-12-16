"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2, Download } from "lucide-react";
import { db, tables, Row, day } from "@/lib/core";

export default function Crud({ table, data, reload }: { table: string; data: Record<string, Row[]>; reload: () => Promise<void> }) {
  const { title, fields } = tables[table];
  const [edit, setEdit] = useState<string>();
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const schema = z.object(Object.fromEntries(fields.map(f => {
    let s: z.ZodTypeAny = z.string();
    if (f.req) s = z.string().min(1, "Verplicht");
    if (f.t === "number") s = s.refine(v => v === "" || (Number.isFinite(+v) && +v >= 0), "Vul een getal van 0 of hoger in");
    return [f.k, s];
  })));
  const blank = Object.fromEntries(fields.map(f => [f.k, f.d ?? ""]));
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Row>({ resolver: zodResolver(schema), defaultValues: blank });
  const label = (k: string, v: any) => {
    const f = fields.find(x => x.k === k)!;
    return f.t === "ref" ? data[f.ref!]?.find(r => r.id === v)?.name : f.t === "time" ? v?.slice(0, 5) : v;
  };
  const rows = (data[table] ?? []).filter(r => fields.map(f => label(f.k, r[f.k])).join(" ").toLowerCase().includes(q.toLowerCase()));
  const run = async (p: PromiseLike<{ error: any }>) => {
    const { error } = await p;
    setError(error ? `Niet opgeslagen: ${error.message}` : "");
    if (!error) await reload();
    return !error;
  };
  const save = handleSubmit(async v => {
    const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === "" ? null : x]));
    if (await run(edit ? db!.from(table).update(body).eq("id", edit) : db!.from(table).insert(body))) { setEdit(undefined); reset(blank); }
  });
  const csv = () => {
    const cell = (x: any) => `"${String(x ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const text = [fields.map(f => cell(f.l)), ...rows.map(r => fields.map(f => cell(label(f.k, r[f.k]))))].map(l => l.join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" }));
    a.download = `${table}-${day()}.csv`; a.click();
  };
  return (
    <section className="card">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <div className="flex gap-2"><input className="input !w-40" placeholder="Zoeken" value={q} onChange={e => setQ(e.target.value)} />
          <button className="btn-quiet" onClick={csv} aria-label="Exporteer CSV"><Download size={16} /></button></div>
      </div>
      <form onSubmit={save} className="grid gap-2 my-3 sm:grid-cols-3 lg:grid-cols-4">
        {fields.map(f => (
          <label key={f.k} className="text-sm text-slate-400">{f.l}
            {f.t === "select" || f.t === "ref" ? (
              <select className="input" {...register(f.k)}>
                {f.t === "ref" && <option value="">Geen</option>}
                {f.o?.map(o => <option key={o}>{o}</option>)}
                {f.ref && data[f.ref]?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            ) : <input className="input" type={f.t ?? "text"} step={f.t === "number" ? "any" : undefined} {...register(f.k)} />}
            {errors[f.k] && <span className="text-red-400">{String(errors[f.k]?.message)}</span>}
          </label>
        ))}
        <div className="flex gap-2 items-end">
          <button className="btn" disabled={isSubmitting}>{edit ? "Wijziging opslaan" : "Toevoegen"}</button>
          {edit && <button type="button" className="btn-quiet" onClick={() => { setEdit(undefined); reset(blank); }}>Annuleren</button>}
        </div>
      </form>
      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
      {!rows.length && <p className="text-slate-400 text-sm">Nog niets gevonden. Voeg hierboven je eerste regel toe.</p>}
      <ul className="divide-y divide-line">
        {rows.map(r => (
          <li key={r.id} className="flex gap-2 py-2 items-center text-sm">
            <span className="flex-1 min-w-0 break-words">{fields.map(f => r[f.k] != null && r[f.k] !== "" ? `${f.l}: ${label(f.k, r[f.k])}` : null).filter(Boolean).join(", ")}</span>
            <button className="btn-quiet" aria-label="Bewerken" onClick={() => { setEdit(r.id); reset(Object.fromEntries(fields.map(f => [f.k, f.t === "time" ? (r[f.k]?.slice(0, 5) ?? "") : String(r[f.k] ?? "")]))); }}><Pencil size={16} /></button>
            <button className="btn-quiet" aria-label="Verwijderen" onClick={() => confirm("Deze regel verwijderen?") && run(db!.from(table).delete().eq("id", r.id))}><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
