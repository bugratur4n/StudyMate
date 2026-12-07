-- ============================================================================
-- StudyMate Canlı Veritabanı Şeması (Supabase / PostgreSQL)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_backend') THEN
    CREATE ROLE app_backend NOLOGIN;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. TABLOLAR
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admins (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  permissions text,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT admins_pkey PRIMARY KEY (id),
  CONSTRAINT admins_user_id_key UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  course_code character varying(20) NOT NULL,
  course_name character varying(100) NOT NULL,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  class_year smallint,
  semester character varying(10),
  CONSTRAINT courses_pkey PRIMARY KEY (id),
  CONSTRAINT courses_course_code_key UNIQUE (course_code),
  CONSTRAINT courses_class_year_check CHECK (class_year >= 1 AND class_year <= 4),
  CONSTRAINT courses_semester_check CHECK (semester::text = ANY (ARRAY['Güz'::character varying, 'Bahar'::character varying]::text[]))
);

CREATE TABLE IF NOT EXISTS public.group_members (
  group_id uuid NOT NULL,
  user_id uuid NOT NULL,
  joined_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT group_members_pkey PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.matches (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user1_id uuid,
  user2_id uuid,
  study_request1_id uuid,
  study_request2_id uuid,
  compatibility_score numeric(5,2) NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT matches_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  session_id uuid,
  reviewer_id uuid,
  reviewee_id uuid,
  course_contribution_score integer,
  communication_score integer,
  reliability_score integer,
  resource_sharing_score integer,
  study_harmony_score integer,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ratings_pkey PRIMARY KEY (id),
  CONSTRAINT ratings_communication_score_check CHECK (communication_score >= 1 AND communication_score <= 5),
  CONSTRAINT ratings_course_contribution_score_check CHECK (course_contribution_score >= 1 AND course_contribution_score <= 5),
  CONSTRAINT ratings_reliability_score_check CHECK (reliability_score >= 1 AND reliability_score <= 5),
  CONSTRAINT ratings_resource_sharing_score_check CHECK (resource_sharing_score >= 1 AND resource_sharing_score <= 5),
  CONSTRAINT ratings_study_harmony_score_check CHECK (study_harmony_score >= 1 AND study_harmony_score <= 5)
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  reporter_id uuid,
  reported_id uuid,
  reason text NOT NULL,
  status character varying(20) DEFAULT 'pending'::character varying,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT reports_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.resources (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  course_id uuid,
  session_id uuid,
  resource_type character varying(50),
  file_url text NOT NULL,
  uploaded_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT resources_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.sessions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  match_id uuid,
  start_time timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  end_time timestamp with time zone,
  status character varying(20) DEFAULT 'active'::character varying,
  CONSTRAINT sessions_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.study_groups (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  session_id uuid,
  created_by uuid,
  group_name character varying(100),
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT study_groups_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.study_requests (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid,
  course_id uuid,
  preferred_level character varying(20),
  study_preferences text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  topic character varying(255),
  CONSTRAINT study_requests_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.user_courses (
  user_id uuid NOT NULL,
  course_id uuid NOT NULL,
  proficiency_level character varying(20),
  CONSTRAINT user_courses_pkey PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  first_name character varying(50) NOT NULL,
  last_name character varying(50) NOT NULL,
  email character varying(100) NOT NULL,
  password_hash character varying(255) NOT NULL,
  department character varying(100) DEFAULT 'Bilgisayar Mühendisliği'::character varying,
  is_premium boolean DEFAULT false,
  daily_session_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_email_key UNIQUE (email)
);

-- ----------------------------------------------------------------------------
-- 2. FOREIGN KEY KISITLAMALARI
-- ----------------------------------------------------------------------------

ALTER TABLE public.admins ADD CONSTRAINT admins_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.group_members ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_members ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.matches ADD CONSTRAINT matches_study_request1_id_fkey FOREIGN KEY (study_request1_id) REFERENCES study_requests(id) ON DELETE CASCADE;
ALTER TABLE public.matches ADD CONSTRAINT matches_study_request2_id_fkey FOREIGN KEY (study_request2_id) REFERENCES study_requests(id) ON DELETE CASCADE;
ALTER TABLE public.matches ADD CONSTRAINT matches_user1_id_fkey FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.matches ADD CONSTRAINT matches_user2_id_fkey FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.ratings ADD CONSTRAINT ratings_reviewee_id_fkey FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.ratings ADD CONSTRAINT ratings_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.ratings ADD CONSTRAINT ratings_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
ALTER TABLE public.reports ADD CONSTRAINT reports_reported_id_fkey FOREIGN KEY (reported_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.reports ADD CONSTRAINT reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.resources ADD CONSTRAINT resources_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.resources ADD CONSTRAINT resources_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL;
ALTER TABLE public.resources ADD CONSTRAINT resources_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.sessions ADD CONSTRAINT sessions_match_id_fkey FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE public.study_groups ADD CONSTRAINT study_groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.study_groups ADD CONSTRAINT study_groups_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL;
ALTER TABLE public.study_requests ADD CONSTRAINT study_requests_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.study_requests ADD CONSTRAINT study_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE public.user_courses ADD CONSTRAINT user_courses_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.user_courses ADD CONSTRAINT user_courses_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- ----------------------------------------------------------------------------
-- 3. İNDEKSLER
-- ----------------------------------------------------------------------------

CREATE INDEX idx_courses_class_semester ON public.courses USING btree (class_year, semester);
CREATE INDEX idx_matches_users_active ON public.matches USING btree (user1_id, user2_id, is_active);
CREATE INDEX idx_ratings_reviewee ON public.ratings USING btree (reviewee_id);
CREATE INDEX idx_resources_session ON public.resources USING btree (session_id);
CREATE INDEX idx_sessions_match_status ON public.sessions USING btree (match_id, status, start_time);
CREATE INDEX idx_study_requests_course_topic ON public.study_requests USING btree (course_id, topic) WHERE (is_active = true);
CREATE INDEX idx_study_requests_user_course_active ON public.study_requests USING btree (user_id, course_id, is_active);

-- ----------------------------------------------------------------------------
-- 4. YARDIMCI FONKSİYONLAR VE VIEW
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_app_user_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
    SELECT NULLIF(current_setting('app.user_id', true), '')::UUID;
$function$;

CREATE OR REPLACE FUNCTION public.is_study_group_creator(p_group_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.study_groups sg
        WHERE sg.id = p_group_id
          AND sg.created_by = public.current_app_user_id()
    );
$function$;

CREATE OR REPLACE FUNCTION public.is_study_group_member(p_group_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.group_members gm
        WHERE gm.group_id = p_group_id
          AND gm.user_id = public.current_app_user_id()
    );
$function$;

CREATE OR REPLACE VIEW public.active_matching_pool WITH (security_invoker=true) AS
 SELECT sr.id AS request_id,
    u.id AS user_id,
    (u.first_name::text || ' '::text) || u.last_name::text AS user_full_name,
    c.id AS course_id,
    c.course_code,
    c.course_name,
    sr.preferred_level,
    sr.study_preferences,
    ( SELECT COALESCE(avg(ratings.reliability_score), 5::numeric) AS "coalesce"
           FROM ratings
          WHERE ratings.reviewee_id = u.id) AS avg_reliability_score,
    sr.created_at
   FROM study_requests sr
     JOIN users u ON sr.user_id = u.id
     JOIN courses c ON sr.course_id = c.id
  WHERE sr.is_active = true;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) VE POLİTİKALAR
-- ----------------------------------------------------------------------------

ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY admins_backend_select ON public.admins AS PERMISSIVE FOR SELECT TO app_backend USING ((user_id = current_app_user_id()));
CREATE POLICY courses_backend_select ON public.courses AS PERMISSIVE FOR SELECT TO app_backend USING (true);

CREATE POLICY group_members_backend_delete ON public.group_members AS PERMISSIVE FOR DELETE TO app_backend USING (((user_id = current_app_user_id()) OR is_study_group_creator(group_id)));
CREATE POLICY group_members_backend_insert ON public.group_members AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK (((user_id = current_app_user_id()) OR is_study_group_creator(group_id)));
CREATE POLICY group_members_backend_select ON public.group_members AS PERMISSIVE FOR SELECT TO app_backend USING (((user_id = current_app_user_id()) OR is_study_group_creator(group_id)));
CREATE POLICY group_members_backend_update ON public.group_members AS PERMISSIVE FOR UPDATE TO app_backend USING (((user_id = current_app_user_id()) OR is_study_group_creator(group_id))) WITH CHECK (((user_id = current_app_user_id()) OR is_study_group_creator(group_id)));

CREATE POLICY matches_backend_delete ON public.matches AS PERMISSIVE FOR DELETE TO app_backend USING (((user1_id = current_app_user_id()) OR (user2_id = current_app_user_id())));
CREATE POLICY matches_backend_insert ON public.matches AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK (((user1_id = current_app_user_id()) OR (user2_id = current_app_user_id())));
CREATE POLICY matches_backend_select ON public.matches AS PERMISSIVE FOR SELECT TO app_backend USING (((user1_id = current_app_user_id()) OR (user2_id = current_app_user_id())));
CREATE POLICY matches_backend_update ON public.matches AS PERMISSIVE FOR UPDATE TO app_backend USING (((user1_id = current_app_user_id()) OR (user2_id = current_app_user_id()))) WITH CHECK (((user1_id = current_app_user_id()) OR (user2_id = current_app_user_id())));

CREATE POLICY ratings_backend_delete ON public.ratings AS PERMISSIVE FOR DELETE TO app_backend USING ((reviewer_id = current_app_user_id()));
CREATE POLICY ratings_backend_insert ON public.ratings AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((reviewer_id = current_app_user_id()));
CREATE POLICY ratings_backend_select ON public.ratings AS PERMISSIVE FOR SELECT TO app_backend USING (true);
CREATE POLICY ratings_backend_update ON public.ratings AS PERMISSIVE FOR UPDATE TO app_backend USING ((reviewer_id = current_app_user_id())) WITH CHECK ((reviewer_id = current_app_user_id()));

CREATE POLICY reports_backend_delete ON public.reports AS PERMISSIVE FOR DELETE TO app_backend USING ((reporter_id = current_app_user_id()));
CREATE POLICY reports_backend_insert ON public.reports AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((reporter_id = current_app_user_id()));
CREATE POLICY reports_backend_select ON public.reports AS PERMISSIVE FOR SELECT TO app_backend USING ((reporter_id = current_app_user_id()));
CREATE POLICY reports_backend_update ON public.reports AS PERMISSIVE FOR UPDATE TO app_backend USING ((reporter_id = current_app_user_id())) WITH CHECK ((reporter_id = current_app_user_id()));

CREATE POLICY resources_backend_delete ON public.resources AS PERMISSIVE FOR DELETE TO app_backend USING ((user_id = current_app_user_id()));
CREATE POLICY resources_backend_insert ON public.resources AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((user_id = current_app_user_id()));
CREATE POLICY resources_backend_select ON public.resources AS PERMISSIVE FOR SELECT TO app_backend USING (((user_id = current_app_user_id()) OR ((session_id IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM (sessions s
     JOIN matches m ON ((m.id = s.match_id)))
  WHERE ((s.id = resources.session_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id()))))))));
CREATE POLICY resources_backend_update ON public.resources AS PERMISSIVE FOR UPDATE TO app_backend USING ((user_id = current_app_user_id())) WITH CHECK ((user_id = current_app_user_id()));

CREATE POLICY sessions_backend_delete ON public.sessions AS PERMISSIVE FOR DELETE TO app_backend USING ((EXISTS ( SELECT 1
   FROM matches m
  WHERE ((m.id = sessions.match_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id()))))));
CREATE POLICY sessions_backend_insert ON public.sessions AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((EXISTS ( SELECT 1
   FROM matches m
  WHERE ((m.id = sessions.match_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id()))))));
CREATE POLICY sessions_backend_select ON public.sessions AS PERMISSIVE FOR SELECT TO app_backend USING ((EXISTS ( SELECT 1
   FROM matches m
  WHERE ((m.id = sessions.match_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id()))))));
CREATE POLICY sessions_backend_update ON public.sessions AS PERMISSIVE FOR UPDATE TO app_backend USING ((EXISTS ( SELECT 1
   FROM matches m
  WHERE ((m.id = sessions.match_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id())))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM matches m
  WHERE ((m.id = sessions.match_id) AND ((m.user1_id = current_app_user_id()) OR (m.user2_id = current_app_user_id()))))));

CREATE POLICY study_groups_backend_delete ON public.study_groups AS PERMISSIVE FOR DELETE TO app_backend USING ((created_by = current_app_user_id()));
CREATE POLICY study_groups_backend_insert ON public.study_groups AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((created_by = current_app_user_id()));
CREATE POLICY study_groups_backend_select ON public.study_groups AS PERMISSIVE FOR SELECT TO app_backend USING (((created_by = current_app_user_id()) OR is_study_group_member(id)));
CREATE POLICY study_groups_backend_update ON public.study_groups AS PERMISSIVE FOR UPDATE TO app_backend USING ((created_by = current_app_user_id())) WITH CHECK ((created_by = current_app_user_id()));

CREATE POLICY study_requests_backend_delete ON public.study_requests AS PERMISSIVE FOR DELETE TO app_backend USING ((user_id = current_app_user_id()));
CREATE POLICY study_requests_backend_insert ON public.study_requests AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((user_id = current_app_user_id()));
CREATE POLICY study_requests_backend_select ON public.study_requests AS PERMISSIVE FOR SELECT TO app_backend USING (((is_active = true) OR (user_id = current_app_user_id())));
CREATE POLICY study_requests_backend_update ON public.study_requests AS PERMISSIVE FOR UPDATE TO app_backend USING ((user_id = current_app_user_id())) WITH CHECK ((user_id = current_app_user_id()));

CREATE POLICY user_courses_backend_all ON public.user_courses AS PERMISSIVE FOR ALL TO app_backend USING ((user_id = current_app_user_id())) WITH CHECK ((user_id = current_app_user_id()));

CREATE POLICY users_backend_delete ON public.users AS PERMISSIVE FOR DELETE TO app_backend USING ((id = current_app_user_id()));
CREATE POLICY users_backend_insert ON public.users AS PERMISSIVE FOR INSERT TO app_backend WITH CHECK ((id = current_app_user_id()));
CREATE POLICY users_backend_select ON public.users AS PERMISSIVE FOR SELECT TO app_backend USING (true);
CREATE POLICY users_backend_update ON public.users AS PERMISSIVE FOR UPDATE TO app_backend USING ((id = current_app_user_id())) WITH CHECK ((id = current_app_user_id()));

-- ----------------------------------------------------------------------------
-- 6. ROL İZİNLERİ (GRANT)
-- ----------------------------------------------------------------------------

GRANT DELETE, INSERT, SELECT, UPDATE ON public.active_matching_pool TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.active_matching_pool TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.admins TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.admins TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.courses TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.courses TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.group_members TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.group_members TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.matches TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.matches TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.ratings TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.ratings TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.reports TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.reports TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.resources TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.resources TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.sessions TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.sessions TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.study_groups TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.study_groups TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.study_requests TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.study_requests TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.user_courses TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.user_courses TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON public.users TO app_backend;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON public.users TO service_role;
