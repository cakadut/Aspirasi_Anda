CREATE OR REPLACE VIEW public.public_aspirations AS
 SELECT ticket_no::text AS ticket_code,
    judul::text AS title,
    kategori::text AS category,
        CASE upper(status::text)
            WHEN 'BARU'::text THEN 'submit'::text
            WHEN 'MENUNGGU_KLARIFIKASI'::text THEN 'diterima'::text
            ELSE lower(status::text)
        END AS status,
    created_at AS submitted_at,
    updated_at,
    public_progress,
        'Anonim'::text AS display_name,
    NULL::text AS faculty_program,
        CASE
            WHEN NULLIF(npm, ''::text) IS NULL THEN isi_aspirasi
            ELSE replace(isi_aspirasi, npm, '[NPM disembunyikan]'::text)
        END AS description
   FROM public.aspirations
  WHERE is_public IS TRUE;
