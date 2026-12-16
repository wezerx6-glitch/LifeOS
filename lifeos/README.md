# LifeOS
1. Installeer Node.js 20 of nieuwer.
2. Maak een project op supabase.com en voer `supabase/schema.sql` uit in de SQL Editor.
3. `cp .env.example .env.local` en vul de Project URL en anon/publishable key in (nooit de service_role key).
4. `npm install` en `npm run dev`, open http://localhost:3000 en maak een account.

Docker: `docker build --build-arg NEXT_PUBLIC_SUPABASE_URL=... --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=... -t lifeos .` en `docker run -p 3000:3000 lifeos`.

Salaris is een bruto schatting: uren × uurloon × (1 + toeslag). De toeslag geldt voor de hele dienst en een gewijzigd uurloon telt ook voor oude diensten.
Per tabel worden maximaal 1000 regels geladen.

Nog niet gebouwd: shadcn/ui, light mode, PWA, notificaties, weekrapport, aanpasbare widgets, sportfrequentiegrafiek, trainingsschema-sjablonen, demo-data.
