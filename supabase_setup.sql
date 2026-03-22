-- Copy and paste this SQL into your Supabase SQL Editor to create the necessary table

create table if not exists app_data (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table app_data enable row level security;

-- Create policies to allow public access (since this app currently doesn't use authentication)
-- Note: In a production app with authentication, you should restrict this to authenticated users
create policy "Allow public read access"
  on app_data for select
  using (true);

create policy "Allow public insert access"
  on app_data for insert
  with check (true);

create policy "Allow public update access"
  on app_data for update
  using (true);
