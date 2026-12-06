create function private.admin_aspiration_report_data(p_from date, p_through date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  report jsonb;
begin
  if auth.uid() is null or private.is_admin() is not true then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if p_from is null or p_through is null or p_through - p_from not between 0 and 365 then
    raise exception 'Invalid report period' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(to_jsonb(entry) order by entry.day, entry.category, entry.program, entry.status), '[]'::jsonb)
  into report
  from (
    select
      (a.created_at at time zone 'Asia/Jakarta')::date as day,
      coalesce(nullif(btrim(a.kategori::text), ''), 'Tanpa kategori') as category,
      coalesce(nullif(btrim(a.jurusan::text), ''), 'Tanpa jurusan') as program,
      case upper(a.status)
        when 'BARU' then 'submit'
        when 'MENUNGGU_KLARIFIKASI' then 'diterima'
        else lower(a.status)
      end as status,
      count(*) as total
    from public.aspirations a
    where a.created_at >= (p_from::timestamp at time zone 'Asia/Jakarta')
      and a.created_at < ((p_through + 1)::timestamp at time zone 'Asia/Jakarta')
    group by 1, 2, 3, 4
  ) as entry;

  return report;
end;
$$;

revoke all on function private.admin_aspiration_report_data(date, date) from public, anon, authenticated;
grant execute on function private.admin_aspiration_report_data(date, date) to authenticated;

create function public.admin_aspiration_report(p_from date, p_through date)
returns jsonb
language sql
stable
security invoker
set search_path = ''
begin atomic
  select private.admin_aspiration_report_data(p_from, p_through);
end;

revoke all on function public.admin_aspiration_report(date, date) from public, anon, authenticated;
grant execute on function public.admin_aspiration_report(date, date) to authenticated;
