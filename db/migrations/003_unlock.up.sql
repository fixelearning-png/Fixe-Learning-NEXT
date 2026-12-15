-- Desbloqueio manual de aulas (professor/coordenação): uma aula fica aberta para o aluno mesmo sem 70% na anterior.
CREATE TABLE IF NOT EXISTS lesson_unlocks (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  unlocked_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
