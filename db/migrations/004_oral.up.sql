-- Prática oral: gravação da tarefa final falada de cada aula (o professor ouve e comenta).
CREATE TABLE IF NOT EXISTS oral_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  card_id text NOT NULL,
  file_path text NOT NULL,
  file_mime text NOT NULL,
  seconds numeric,
  transcript text,
  teacher_note text,
  reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS oral_recordings_user_lesson ON oral_recordings(user_id, lesson_id, created_at DESC);
