-- Fixe Learning NEXT · esquema inicial do MVP
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid REFERENCES organisations(id),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student','teacher','coordinator','admin','finance')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('active','pending','suspended','archived')),
  email_verified_at timestamptz,
  phone text, country text, timezone text NOT NULL DEFAULT 'Africa/Luanda',
  prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  failed_logins int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,                -- sha256 do token do cookie
  user_id uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  user_agent text
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE auth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  kind text NOT NULL CHECK (kind IN ('verify_email','reset_password')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  terms_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE security_events (
  id bigserial PRIMARY KEY,
  user_id uuid REFERENCES users(id),
  email text, event text NOT NULL, ip text,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id),
  action text NOT NULL,
  object_type text NOT NULL,
  object_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

-- Catálogo: Programa > Curso/nível > Unidade > Aula > Actividade
CREATE TABLE programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE, title_pt text NOT NULL, title_en text NOT NULL,
  position int NOT NULL DEFAULT 0
);

CREATE TABLE courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_id uuid NOT NULL REFERENCES programmes(id),
  slug text NOT NULL UNIQUE, title text NOT NULL, level text NOT NULL,
  modality text NOT NULL DEFAULT 'híbrido', duration text, language text NOT NULL DEFAULT 'en-GB',
  price_kz numeric(12,2) NOT NULL DEFAULT 0,
  description text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id),
  slug text NOT NULL, title text NOT NULL, position int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  UNIQUE (course_id, slug)
);

CREATE TABLE lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES units(id),
  slug text NOT NULL, code text NOT NULL, title text NOT NULL,
  kind text NOT NULL DEFAULT 'lesson' CHECK (kind IN ('lesson','social_club')),
  summary_pt text, objectives jsonb NOT NULL DEFAULT '[]'::jsonb,
  position int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','published','archived')),
  version int NOT NULL DEFAULT 1,
  source_ref text, review_note text,
  available_from timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unit_id, slug)
);

CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,             -- identificador lógico (ex.: audio:L01_Dialogue_B)
  lesson_id uuid REFERENCES lessons(id), -- aula a que pertence (controla o acesso)
  kind text NOT NULL CHECK (kind IN ('image','audio','video','captions','document','card')),
  title text, storage_path text NOT NULL, storage_path_low text, captions_path text, poster_path text,
  mime text NOT NULL, bytes bigint, duration_s numeric(8,2),
  transcript text, cues jsonb, source_ref text, alt_text text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES lessons(id),
  slug text NOT NULL, position int NOT NULL,
  type text NOT NULL, title text NOT NULL,
  stage text NOT NULL DEFAULT 'practice',  -- objectivos, contexto, compreensão, modelo, prática, revisão, extensão
  instructions_pt text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  required boolean NOT NULL DEFAULT true,
  scored boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  version int NOT NULL DEFAULT 1,
  source_slides text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lesson_id, slug)
);
CREATE INDEX activities_lesson ON activities(lesson_id, position);

CREATE TABLE activity_versions (
  id bigserial PRIMARY KEY,
  activity_id uuid NOT NULL REFERENCES activities(id),
  version int NOT NULL, content jsonb NOT NULL, title text NOT NULL,
  changed_by uuid REFERENCES users(id), changed_at timestamptz NOT NULL DEFAULT now()
);

-- Matrículas e pagamentos
CREATE TABLE enrolments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  course_id uuid NOT NULL REFERENCES courses(id),
  plan text NOT NULL DEFAULT 'nível completo',
  price_kz numeric(12,2) NOT NULL,          -- preço guardado no momento da matrícula
  coupon text, discount_kz numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment','pending_validation','active','suspended','cancelled','completed')),
  created_at timestamptz NOT NULL DEFAULT now(), activated_at timestamptz,
  UNIQUE (user_id, course_id)
);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrolment_id uuid NOT NULL REFERENCES enrolments(id),
  amount_kz numeric(12,2) NOT NULL, method text NOT NULL DEFAULT 'transferência',
  reference text, proof_path text, proof_mime text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','validated','rejected','correction_requested')),
  review_note text, reviewed_by uuid REFERENCES users(id), reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Turmas, sessões ao vivo, assiduidade, tarefas
CREATE TABLE classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id),
  name text NOT NULL, teacher_id uuid REFERENCES users(id),
  starts_on date, ends_on date, capacity int NOT NULL DEFAULT 12,
  schedule text, status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived'))
);
CREATE TABLE class_members (
  class_id uuid NOT NULL REFERENCES classes(id),
  user_id uuid NOT NULL REFERENCES users(id),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (class_id, user_id)
);
CREATE TABLE live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id),
  lesson_id uuid REFERENCES lessons(id),
  title text NOT NULL, starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
  provider text NOT NULL DEFAULT 'google_meet', meeting_url text
);
CREATE TABLE attendance (
  live_session_id uuid NOT NULL REFERENCES live_sessions(id),
  user_id uuid NOT NULL REFERENCES users(id),
  status text NOT NULL CHECK (status IN ('present','late','absent','excused')),
  note text, recorded_by uuid REFERENCES users(id), recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (live_session_id, user_id)
);
CREATE TABLE assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id),
  lesson_id uuid REFERENCES lessons(id),
  title text NOT NULL, instructions text NOT NULL, due_at timestamptz,
  created_by uuid REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id),
  user_id uuid NOT NULL REFERENCES users(id),
  text_answer text, file_path text, file_mime text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','graded','returned')),
  grade numeric(5,2), comment text, graded_by uuid REFERENCES users(id), graded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, user_id)
);

-- Progresso
CREATE TABLE activity_progress (
  user_id uuid NOT NULL REFERENCES users(id),
  activity_id uuid NOT NULL REFERENCES activities(id),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
  score numeric(6,2), max_score numeric(6,2), attempts int NOT NULL DEFAULT 0,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  activity_version int NOT NULL DEFAULT 1,
  first_completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, activity_id)
);
CREATE TABLE attempts (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  activity_id uuid NOT NULL REFERENCES activities(id),
  activity_version int NOT NULL,
  answers jsonb NOT NULL, score numeric(6,2) NOT NULL, max_score numeric(6,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE lesson_progress (
  user_id uuid NOT NULL REFERENCES users(id),
  lesson_id uuid NOT NULL REFERENCES lessons(id),
  last_activity_id uuid REFERENCES activities(id),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
CREATE TABLE media_progress (
  user_id uuid NOT NULL REFERENCES users(id),
  media_id uuid NOT NULL REFERENCES media(id),
  position_s numeric(8,2) NOT NULL DEFAULT 0, duration_s numeric(8,2),
  completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, media_id)
);
CREATE TABLE learning_events (
  id bigserial PRIMARY KEY,
  user_id uuid REFERENCES users(id), event text NOT NULL,
  object_type text, object_id text, data jsonb NOT NULL DEFAULT '{}'::jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

-- Comunicação
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL, body text NOT NULL, link text,
  read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE email_templates (
  key text PRIMARY KEY, subject text NOT NULL, body text NOT NULL,
  updated_by uuid REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL, template text, subject text NOT NULL, body text NOT NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed')),
  provider text, error text, created_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz
);
CREATE TABLE settings (
  key text PRIMARY KEY, value jsonb NOT NULL,
  updated_by uuid REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now()
);
