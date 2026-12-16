-- As gravações ficam na base de dados (disco permanente no Railway); o serviço da aplicação não tem disco permanente.
ALTER TABLE oral_recordings ADD COLUMN IF NOT EXISTS data bytea;
ALTER TABLE oral_recordings ALTER COLUMN file_path DROP NOT NULL;
