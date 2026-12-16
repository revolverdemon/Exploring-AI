-- Alle tabellen van BESPARK Projectpuls. Dit bestand draait bij elke start: bestaande gegevens blijven staan.

-- Wie mag inloggen. Wachtwoorden staan er alleen als hash in.
create table if not exists gebruikers (
  id int generated always as identity primary key,
  email text not null unique,
  naam text not null,
  rol text not null check (rol in ('projectmanager', 'management')),
  wachtwoord_hash text not null
);

create table if not exists projecten (
  id int generated always as identity primary key,
  naam text not null unique,
  locatie text not null,
  fase text not null check (fase in ('Ontwerp', 'Voorbereiding', 'Uitvoering', 'Oplevering')),
  projectmanager_id int not null references gebruikers on delete restrict,
  opleverdatum date
);

-- Een update van een projectmanager, het voorstel van de AI en de goedkeuring van de projectmanager.
create table if not exists updates (
  id int generated always as identity (start with 101) primary key,
  project_id int not null references projecten on delete cascade,
  auteur_id int not null references gebruikers,
  tekst text not null,
  ingediend timestamptz not null default now(),
  -- Voorstel van de AI (de projectmanager kan alles aanpassen)
  ai_status text not null default 'wacht' check (ai_status in ('wacht', 'bezig', 'klaar', 'mislukt')),
  ai_fout text,
  ai_model text,
  status text check (status in ('op schema', 'aandacht nodig', 'probleem')),
  planning text check (planning in ('op schema', 'achter', 'voor', 'onbekend')),
  budget text check (budget in ('binnen budget', 'risico', 'overschreden', 'onbekend')),
  samenvatting text,
  risicos jsonb not null default '[]',
  acties jsonb not null default '[]',
  escalatie boolean not null default false,
  escalatie_reden text,
  ontbrekende_info text,
  -- Pas na goedkeuring ziet het management deze update
  goedgekeurd boolean not null default false,
  goedgekeurd_op timestamptz
);
create index if not exists updates_per_project on updates (project_id, ingediend desc);

-- Logboek: wie deed wat en wanneer.
create table if not exists logboek (
  id int generated always as identity primary key,
  tijd timestamptz not null default now(),
  wie text not null,
  actie text not null,
  project_id int
);
create index if not exists logboek_per_project on logboek (project_id, tijd);

-- Extra slot (row level security): als de database ooit een openbare API krijgt (zoals bij Supabase), kan alleen de server erbij.
alter table gebruikers enable row level security;
alter table projecten enable row level security;
alter table updates enable row level security;
alter table logboek enable row level security;
