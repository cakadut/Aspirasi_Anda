create table private.aspiration_photos (
  aspiration_id uuid primary key references public.aspirations(id) on delete cascade,
  photo bytea not null check (octet_length(photo) between 4 and 512000)
);

revoke all on private.aspiration_photos from public, anon, authenticated;

create function public.submit_aspiration_with_photo(
  p_student_name text, p_student_number text, p_faculty_program text,
  p_category text, p_title text, p_description text, p_show_name boolean,
  p_photo_base64 text
)
returns table(ticket_code text)
language plpgsql security definer set search_path = ''
as $$
declare
  photo_bytes bytea;
  submitted_code text;
begin
  if p_photo_base64 is null or length(p_photo_base64) not between 4 and 682668 then
    raise exception 'Ukuran foto melebihi batas atau foto tidak valid' using errcode = '22023';
  end if;
  photo_bytes := decode(p_photo_base64, 'base64');
  if octet_length(photo_bytes) not between 4 and 512000
    or substring(photo_bytes from 1 for 3) <> decode('ffd8ff', 'hex')
    or substring(photo_bytes from octet_length(photo_bytes)-1 for 2) <> decode('ffd9', 'hex') then
    raise exception 'Foto harus berupa JPEG dengan ukuran maksimal 500 KB' using errcode = '22023';
  end if;

  select s.ticket_code into strict submitted_code
  from public.submit_aspiration_with_visibility(
    p_student_name, p_student_number, p_faculty_program, p_category,
    p_title, p_description, p_show_name
  ) s;

  insert into private.aspiration_photos (aspiration_id, photo)
  select a.id, photo_bytes from public.aspirations a where a.ticket_no = submitted_code;
  if not found then raise exception 'Tiket tidak ditemukan'; end if;

  return query select submitted_code;
end;
$$;

create function public.admin_get_aspiration_photo(p_id uuid)
returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Akses admin ditolak' using errcode = '42501';
  end if;
  return (
    select replace(encode(p.photo, 'base64'), chr(10), '')
    from private.aspiration_photos p where p.aspiration_id = p_id
  );
end;
$$;

revoke all on function public.submit_aspiration_with_photo(text,text,text,text,text,text,boolean,text) from public;
grant execute on function public.submit_aspiration_with_photo(text,text,text,text,text,text,boolean,text) to anon, authenticated;
revoke all on function public.admin_get_aspiration_photo(uuid) from public, anon;
grant execute on function public.admin_get_aspiration_photo(uuid) to authenticated;
