-- Alle tabellen van de site. Dit bestand mag vaker draaien: bestaande gegevens blijven staan.

create table if not exists gebruikers (
  id uuid primary key references auth.users on delete cascade,
  naam text not null,
  stad text not null
);

create table if not exists bedrijven (
  id int generated always as identity primary key,
  eigenaar uuid unique references auth.users on delete cascade,
  naam text not null,
  uitleg text not null,
  stad text not null,
  adres text not null,
  categorie text not null,
  voorbeeld text unique -- alleen gevuld bij de voorbeeldbedrijven
);

-- Een tijdslot herhaalt zich elke week. dag: 1 = maandag, 7 = zondag.
create table if not exists tijdsloten (
  id int generated always as identity primary key,
  bedrijf_id int not null references bedrijven on delete cascade,
  dag int not null check (dag between 1 and 7),
  begintijd time not null,
  eindtijd time not null check (eindtijd > begintijd),
  max_bestellingen int not null check (max_bestellingen between 1 and 500),
  unique (bedrijf_id, dag, begintijd, eindtijd)
);

create table if not exists verrassingspakketten (
  id int generated always as identity primary key,
  bedrijf_id int not null references bedrijven on delete cascade,
  titel text not null,
  verhaal text not null,
  prijs numeric(7,2) not null check (prijs > 0),
  aantal int not null check (aantal >= 0), -- kan nooit onder 0: zo wordt er nooit te veel verkocht
  is_eten boolean not null,
  allergenen text,
  houdbaar_tot date,
  inhoud jsonb not null, -- geheim: alleen voor het bedrijf
  gepauzeerd boolean not null default false,
  aangemaakt timestamptz not null default now(),
  check (not is_eten or (allergenen is not null and houdbaar_tot is not null))
);
create index if not exists pakketten_per_bedrijf on verrassingspakketten (bedrijf_id);
alter table verrassingspakketten add column if not exists taal text not null default 'nl' check (taal in ('nl', 'en'));
alter table verrassingspakketten add column if not exists vertalingen jsonb not null default '[]'; -- geheim, net als inhoud

-- Een bestelling bewaart zijn eigen kopie van de gegevens.
-- Zo blijft hij kloppen als het bedrijf het pakket of tijdslot later wijzigt of verwijdert.
create table if not exists bestellingen (
  nummer int generated always as identity (start with 1001) primary key,
  betaal_id uuid not null unique, -- voorkomt een dubbele bestelling bij twee keer klikken
  gebruiker_id uuid not null references auth.users on delete cascade,
  bedrijf_id int not null references bedrijven on delete cascade,
  pakket_id int references verrassingspakketten on delete set null,
  tijdslot_id int references tijdsloten on delete set null,
  titel text not null,
  aantal int not null check (aantal > 0),
  bedrag numeric(8,2) not null,
  allergenen text,
  inhoud jsonb not null, -- geheim: alleen voor het bedrijf
  ophaaldatum date not null,
  begintijd time not null,
  eindtijd time not null,
  ophaalcode text not null unique,
  besteld_op timestamptz not null default now(),
  opgehaald_op timestamptz
);
create index if not exists bestellingen_per_gebruiker on bestellingen (gebruiker_id);
create index if not exists bestellingen_per_bedrijf on bestellingen (bedrijf_id);
create index if not exists bestellingen_per_tijdslot on bestellingen (tijdslot_id, ophaaldatum);

-- Bedrijven van voor de bredere categorieën krijgen hun nieuwe categorie.
update bedrijven set categorie = case
    when categorie in ('Bakkerij', 'Supermarkt', 'Restaurant', 'Café', 'Groente en fruit') then 'Eten en drinken'
    when categorie = 'Kleding' then 'Mode'
    when categorie = 'Drogisterij' then 'Verzorging'
    when categorie = 'Boeken en speelgoed' then 'Vrije tijd'
  end
  where categorie in ('Bakkerij', 'Supermarkt', 'Restaurant', 'Café', 'Groente en fruit', 'Kleding', 'Drogisterij', 'Boeken en speelgoed');

-- De eerstvolgende datum van een wekelijks tijdslot (vandaag telt mee tot de eindtijd).
create or replace function volgende_datum(dag int, eindtijd time) returns date language sql stable as $$
  select case
    when extract(isodow from n)::int = dag and n::time >= eindtijd then n::date + 7
    else n::date + (dag - extract(isodow from n)::int + 7) % 7
  end
  from (select now() at time zone 'Europe/Amsterdam' as n) t
$$;

-- Wanneer een bedrijf de AI gebruikte. Nodig voor de limiet op het aantal AI-aanvragen.
create table if not exists ai_verzoeken (
  id bigint generated always as identity primary key,
  bedrijf_id int not null references bedrijven on delete cascade,
  tijd timestamptz not null default now()
);
create index if not exists ai_verzoeken_per_bedrijf on ai_verzoeken (bedrijf_id, tijd);
alter table ai_verzoeken enable row level security;

-- Elk tijdslot op zijn eerstvolgende datum, met het aantal plekken dat nog vrij is.
create or replace view vrije_tijdsloten with (security_invoker = true) as
  select s.id, s.bedrijf_id, s.dag, d.datum, s.max_bestellingen,
    to_char(s.begintijd, 'HH24:MI') as begin, to_char(s.eindtijd, 'HH24:MI') as eind,
    (s.max_bestellingen - (select count(*) from bestellingen b where b.tijdslot_id = s.id and b.ophaaldatum = d.datum))::int as vrij
  from tijdsloten s cross join lateral (select volgende_datum(s.dag, s.eindtijd) as datum) d;

-- Op slot voor de openbare Supabase-API. Alleen de server van de site kan erbij.
alter table gebruikers enable row level security;
alter table bedrijven enable row level security;
alter table tijdsloten enable row level security;
alter table verrassingspakketten enable row level security;
alter table bestellingen enable row level security;
