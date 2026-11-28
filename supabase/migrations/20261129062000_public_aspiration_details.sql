create or replace view public.public_aspirations as
select ticket_no::text as ticket_code,
       judul::text as title,
       kategori::text as category,
       case upper(status::text)
           when 'BARU' then 'submit'
           when 'MENUNGGU_KLARIFIKASI' then 'diterima'
           else lower(status::text)
       end as status,
       created_at as submitted_at,
       updated_at,
       public_progress,
       case when show_name is true then coalesce(nullif(btrim(nama::text), ''), 'Anonim')
            else 'Anonim' end as display_name,
       jurusan::text as faculty_program,
       case when nullif(npm::text, '') is null then isi_aspirasi::text
            else replace(isi_aspirasi::text, npm::text, '[NPM disembunyikan]')
       end as description
from public.aspirations
where is_public is true;
