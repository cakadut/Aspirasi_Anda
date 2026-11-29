alter table private.admin_members add column if not exists is_super_admin boolean not null default false;

insert into private.admin_members(user_id, is_super_admin)
select id, true from auth.users where lower(email) = 'cakadut@gmail.com' and email_confirmed_at is not null
on conflict (user_id) do update set is_super_admin = true;

create or replace function private.protect_super_admin()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.is_super_admin then
    if tg_op = 'DELETE' then
      raise exception 'Super Admin tidak bisa dihapus' using errcode = '42501';
    elsif new.user_id <> old.user_id or not new.is_super_admin then
      raise exception 'Super Admin tidak bisa diubah' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists protect_super_admin on private.admin_members;
create trigger protect_super_admin before update or delete on private.admin_members
for each row execute function private.protect_super_admin();

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admin_members m
    join auth.users u on u.id = m.user_id
    where m.user_id = auth.uid() and u.email_confirmed_at is not null);
$$;

create or replace function public.admin_list_members()
returns table (user_id uuid, email text, is_super_admin boolean, confirmed boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Akses admin ditolak' using errcode = '42501'; end if;
  return query select m.user_id, u.email::text, m.is_super_admin, u.email_confirmed_at is not null
    from private.admin_members m join auth.users u on u.id = m.user_id
    order by m.is_super_admin desc, u.email;
end;
$$;

create or replace function public.admin_remove_member(p_user_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() or p_user_id = auth.uid() then
    raise exception 'Akses admin ditolak' using errcode = '42501';
  end if;
  delete from private.admin_members where user_id = p_user_id;
  return found;
end;
$$;

create or replace function public.admin_invite_member_grant(p_actor uuid, p_email text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from private.admin_members m join auth.users u on u.id=m.user_id
                 where m.user_id=p_actor and u.email_confirmed_at is not null) then
    raise exception 'Akses admin ditolak' using errcode = '42501';
  end if;
  select id into v_id from auth.users where lower(email)=lower(trim(p_email));
  if v_id is null then return false; end if;
  insert into private.admin_members(user_id) values(v_id) on conflict do nothing;
  return true;
end;
$$;

create or replace function public.admin_invite_member_lookup(p_email text)
returns table (confirmed boolean, member boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Akses admin ditolak' using errcode = '42501'; end if;
  return query select u.email_confirmed_at is not null, m.user_id is not null
    from auth.users u left join private.admin_members m on m.user_id=u.id
    where lower(u.email)=lower(trim(p_email));
end;
$$;

revoke all on function public.admin_list_members(), public.admin_remove_member(uuid), public.admin_invite_member_lookup(text) from public, anon;
grant execute on function public.admin_list_members(), public.admin_remove_member(uuid), public.admin_invite_member_lookup(text) to authenticated;
revoke all on function public.admin_invite_member_grant(uuid,text) from public, anon, authenticated;
grant execute on function public.admin_invite_member_grant(uuid,text) to service_role;
