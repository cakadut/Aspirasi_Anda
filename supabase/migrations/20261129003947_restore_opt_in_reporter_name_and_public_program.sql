CREATE OR REPLACE VIEW public.public_aspirations AS
SELECT ticket_no::text AS ticket_code, judul::text AS title, kategori::text AS category,
    CASE upper(status::text) WHEN 'BARU' THEN 'submit'
        WHEN 'MENUNGGU_KLARIFIKASI' THEN 'diterima' ELSE lower(status::text) END AS status,
    created_at AS submitted_at, updated_at, public_progress,
    CASE WHEN show_name IS TRUE THEN COALESCE(NULLIF(btrim(nama::text), ''), 'Anonim')
        ELSE 'Anonim' END AS display_name,
    jurusan::text AS faculty_program,
    CASE WHEN NULLIF(npm, '') IS NULL THEN isi_aspirasi
        ELSE replace(isi_aspirasi, npm, '[NPM disembunyikan]') END AS description
FROM public.aspirations WHERE is_public IS TRUE;
