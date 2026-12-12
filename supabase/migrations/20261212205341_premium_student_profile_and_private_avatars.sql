alter table public.student_profiles add column if not exists college text check (char_length(college) between 1 and 160), add column if not exists department text check (char_length(department) between 1 and 120), add column if not exists study_year text check (char_length(study_year) between 1 and 40), add column if not exists avatar_path text;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('arise-avatars','arise-avatars',false,2097152,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy arise_avatar_select on storage.objects for select to authenticated using (bucket_id='arise-avatars' and name=(select auth.uid())::text||'/avatar.jpg');
create policy arise_avatar_insert on storage.objects for insert to authenticated with check (bucket_id='arise-avatars' and name=(select auth.uid())::text||'/avatar.jpg');
create policy arise_avatar_update on storage.objects for update to authenticated using (bucket_id='arise-avatars' and name=(select auth.uid())::text||'/avatar.jpg') with check (bucket_id='arise-avatars' and name=(select auth.uid())::text||'/avatar.jpg');
create policy arise_avatar_delete on storage.objects for delete to authenticated using (bucket_id='arise-avatars' and name=(select auth.uid())::text||'/avatar.jpg');
create function public.save_arise_profile_v2(p_name text,p_phone text,p_college text,p_department text,p_year text,p_avatar boolean) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign in first'; end if;
 if coalesce(btrim(p_college),'')='' or coalesce(btrim(p_department),'')='' or coalesce(btrim(p_year),'')='' then raise exception 'Complete college, department and year'; end if;
 perform public.save_student_profile(p_name,p_phone);
 update public.student_profiles set college=btrim(p_college),department=btrim(p_department),study_year=btrim(p_year),avatar_path=case when p_avatar then uid::text||'/avatar.jpg' else null end,updated_at=now(),revision=revision+1 where user_id=uid;
end $$;
revoke all on function public.save_arise_profile_v2(text,text,text,text,text,boolean) from public,anon;
grant execute on function public.save_arise_profile_v2(text,text,text,text,text,boolean) to authenticated;
create function public.my_arise_projects_v2() returns table(id text,status text,topic text,created_at timestamptz,deadline text,brief text,service text,quote numeric) language sql stable security definer set search_path='' as $$
 select e.id,e.status,e.details->>'topic',e.created_at,e.details->>'deadline',e.details->>'brief',e.details->>'service',e.quote from public.enquiries e where e.student_id=auth.uid() and auth.uid() is not null order by e.created_at desc
$$;
revoke all on function public.my_arise_projects_v2() from public,anon;
grant execute on function public.my_arise_projects_v2() to authenticated;
