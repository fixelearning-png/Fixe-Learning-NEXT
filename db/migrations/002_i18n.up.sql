-- Plataforma em inglês com tradução de apoio: instruções e resumos em inglês (o PT passa a ser tradução).
ALTER TABLE activities ADD COLUMN IF NOT EXISTS instructions_en text NOT NULL DEFAULT '';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS summary_en text;
