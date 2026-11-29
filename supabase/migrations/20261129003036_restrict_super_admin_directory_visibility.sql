CREATE OR REPLACE FUNCTION public.admin_list_members()
 RETURNS TABLE(user_id uuid, email text, is_super_admin boolean, confirmed boolean, is_active boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not private.is_admin() then raise exception 'Akses admin ditolak' using errcode='42501'; end if;
  return query select m.user_id,u.email::text,m.is_super_admin,u.email_confirmed_at is not null,m.is_active
    from private.admin_members m join auth.users u on u.id=m.user_id
    where not m.is_super_admin or exists (
      select 1 from private.admin_members actor
      where actor.user_id = (select auth.uid()) and actor.is_super_admin
    )
    order by m.is_super_admin desc,u.email;
end;
$function$
;
