# Nifty 50 Agent UI

## Run
    npm install
    npm run dev
Without a `.env` file it runs in demo mode with made-up prices.

## Connect Supabase
1. Copy `.env.example` to `.env` and fill in your project URL and anon key.
2. Allow the browser to read the table (Supabase SQL editor):

       grant select on public.stock_prices to anon;
       alter table public.stock_prices enable row level security;
       create policy "public read stock_prices" on public.stock_prices for select to anon using (true);

   This makes the table readable by anyone who has your site's anon key.
3. Restart `npm run dev`.

The UI reads `symbol, price, fetched_at, volume` from `stock_prices`.
It shows the last fetch of each day (India time) and the change from the previous fetched day.

The agent (writer) should use the service_role / secret key on the server side only.
