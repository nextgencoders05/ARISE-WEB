-- Restore read access needed by existing portal and staff queries.
-- RLS still restricts students to their own profiles and staff to authorized rows.
alter table public.student_profiles enable row level security;
alter table public.enquiries enable row level security;
grant select on table public.student_profiles, public.enquiries to authenticated;
notify pgrst, 'reload schema';
