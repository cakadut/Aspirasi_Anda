
alter table private.admin_members add column if not exists is_active boolean not null default true;
create or replace function private.protect_super_admin()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.is_super_admin then
    if tg_op = 'DELETE' then raise exception 'Super Admin tidak bisa dihapus' using errcode = '42501'; end if;
    if new.user_id <> old.user_id or not new.is_super_admin or not new.is_active then
      raise exception 'Super Admin harus tetap aktif' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admin_members m
    join auth.users u on u.id=m.user_id
    where m.user_id=auth.uid() and m.is_active and u.email_confirmed_at is not null);
$$;

drop function if exists public.admin_remove_member(uuid);
drop function if exists public.admin_list_members();
create function public.admin_list_members()
returns table(user_id uuid, email text, is_super_admin boolean, confirmed boolean, is_active boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Akses admin ditolak' using errcode='42501'; end if;
  return query select m.user_id,u.email::text,m.is_super_admin,u.email_confirmed_at is not null,m.is_active
    from private.admin_members m join auth.users u on u.id=m.user_id order by m.is_super_admin desc,u.email;
end;
$$;

create or replace function public.admin_set_member_active(p_user_id uuid,p_active boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() or not exists(select 1 from private.admin_members m where m.user_id=auth.uid() and m.is_super_admin) then
    raise exception 'Hanya Super Admin yang boleh mengubah status' using errcode='42501';
  end if;
  update private.admin_members set is_active=p_active where user_id=p_user_id and not is_super_admin;
  return found;
end;
$$;

create or replace function public.admin_invite_member_grant(p_actor uuid, p_email text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from private.admin_members m join auth.users u on u.id=m.user_id
                 where m.user_id=p_actor and m.is_active and u.email_confirmed_at is not null) then
    raise exception 'Akses admin ditolak' using errcode='42501';
  end if;
  select id into v_id from auth.users where lower(email)=lower(trim(p_email));
  if v_id is null then return false; end if;
  insert into private.admin_members(user_id) values(v_id) on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.admin_list_members(), public.admin_set_member_active(uuid,boolean) from public,anon;
grant execute on function public.admin_list_members(), public.admin_set_member_active(uuid,boolean) to authenticated;
