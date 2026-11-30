-- =====================================================
-- 1. HELPER FUNCTIONS
-- =====================================================

CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID
LANGUAGE SQL
STABLE
AS $$
    SELECT NULLIF(
        current_setting('app.user_id', true),
        ''
    )::UUID;
$$;


CREATE OR REPLACE FUNCTION public.is_study_group_creator(
    p_group_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.study_groups sg
        WHERE sg.id = p_group_id
          AND sg.created_by = public.current_app_user_id()
    );
$$;


CREATE OR REPLACE FUNCTION public.is_study_group_member(
    p_group_id UUID
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.group_members gm
        WHERE gm.group_id = p_group_id
          AND gm.user_id = public.current_app_user_id()
    );
$$;


-- Restrict helper function execution permissions.

REVOKE ALL ON FUNCTION public.is_study_group_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_study_group_creator(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_study_group_member(UUID) TO app_backend;
GRANT EXECUTE ON FUNCTION public.is_study_group_creator(UUID) TO app_backend;


-- =====================================================
-- 2. ENABLE ROW LEVEL SECURITY
-- =====================================================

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


-- =====================================================
-- 3. ADMINS POLICIES
-- =====================================================

CREATE POLICY admins_backend_select
ON public.admins
FOR SELECT
TO app_backend
USING (user_id = public.current_app_user_id());


-- =====================================================
-- 4. COURSES POLICIES
-- =====================================================

CREATE POLICY courses_backend_select
ON public.courses
FOR SELECT
TO app_backend
USING (true);


-- =====================================================
-- 5. GROUP MEMBERS POLICIES
-- =====================================================

CREATE POLICY group_members_backend_select
ON public.group_members
FOR SELECT
TO app_backend
USING (
    user_id = public.current_app_user_id()
    OR public.is_study_group_creator(group_id)
);

CREATE POLICY group_members_backend_insert
ON public.group_members
FOR INSERT
TO app_backend
WITH CHECK (
    user_id = public.current_app_user_id()
    OR public.is_study_group_creator(group_id)
);

CREATE POLICY group_members_backend_update
ON public.group_members
FOR UPDATE
TO app_backend
USING (
    user_id = public.current_app_user_id()
    OR public.is_study_group_creator(group_id)
)
WITH CHECK (
    user_id = public.current_app_user_id()
    OR public.is_study_group_creator(group_id)
);

CREATE POLICY group_members_backend_delete
ON public.group_members
FOR DELETE
TO app_backend
USING (
    user_id = public.current_app_user_id()
    OR public.is_study_group_creator(group_id)
);


-- =====================================================
-- 6. MATCHES POLICIES
-- =====================================================

CREATE POLICY matches_backend_select
ON public.matches
FOR SELECT
TO app_backend
USING (
    user1_id = public.current_app_user_id()
    OR user2_id = public.current_app_user_id()
);

CREATE POLICY matches_backend_insert
ON public.matches
FOR INSERT
TO app_backend
WITH CHECK (
    user1_id = public.current_app_user_id()
    OR user2_id = public.current_app_user_id()
);

CREATE POLICY matches_backend_update
ON public.matches
FOR UPDATE
TO app_backend
USING (
    user1_id = public.current_app_user_id()
    OR user2_id = public.current_app_user_id()
)
WITH CHECK (
    user1_id = public.current_app_user_id()
    OR user2_id = public.current_app_user_id()
);

CREATE POLICY matches_backend_delete
ON public.matches
FOR DELETE
TO app_backend
USING (
    user1_id = public.current_app_user_id()
    OR user2_id = public.current_app_user_id()
);


-- =====================================================
-- 7. RATINGS POLICIES
-- =====================================================

CREATE POLICY ratings_backend_select
ON public.ratings
FOR SELECT
TO app_backend
USING (true);

CREATE POLICY ratings_backend_insert
ON public.ratings
FOR INSERT
TO app_backend
WITH CHECK (reviewer_id = public.current_app_user_id());

CREATE POLICY ratings_backend_update
ON public.ratings
FOR UPDATE
TO app_backend
USING (reviewer_id = public.current_app_user_id())
WITH CHECK (reviewer_id = public.current_app_user_id());

CREATE POLICY ratings_backend_delete
ON public.ratings
FOR DELETE
TO app_backend
USING (reviewer_id = public.current_app_user_id());


-- =====================================================
-- 8. REPORTS POLICIES
-- =====================================================

CREATE POLICY reports_backend_select
ON public.reports
FOR SELECT
TO app_backend
USING (reporter_id = public.current_app_user_id());

CREATE POLICY reports_backend_insert
ON public.reports
FOR INSERT
TO app_backend
WITH CHECK (reporter_id = public.current_app_user_id());

CREATE POLICY reports_backend_update
ON public.reports
FOR UPDATE
TO app_backend
USING (reporter_id = public.current_app_user_id())
WITH CHECK (reporter_id = public.current_app_user_id());

CREATE POLICY reports_backend_delete
ON public.reports
FOR DELETE
TO app_backend
USING (reporter_id = public.current_app_user_id());


-- =====================================================
-- 9. RESOURCES POLICIES
-- =====================================================

CREATE POLICY resources_backend_select
ON public.resources
FOR SELECT
TO app_backend
USING (
    user_id = public.current_app_user_id()
    OR (
        session_id IS NOT NULL
        AND EXISTS (
            SELECT 1
            FROM public.sessions s
            JOIN public.matches m
                ON m.id = s.match_id
            WHERE s.id = resources.session_id
              AND (
                  m.user1_id = public.current_app_user_id()
                  OR m.user2_id = public.current_app_user_id()
              )
        )
    )
);

CREATE POLICY resources_backend_insert
ON public.resources
FOR INSERT
TO app_backend
WITH CHECK (user_id = public.current_app_user_id());

CREATE POLICY resources_backend_update
ON public.resources
FOR UPDATE
TO app_backend
USING (user_id = public.current_app_user_id())
WITH CHECK (user_id = public.current_app_user_id());

CREATE POLICY resources_backend_delete
ON public.resources
FOR DELETE
TO app_backend
USING (user_id = public.current_app_user_id());


-- =====================================================
-- 10. SESSIONS POLICIES
-- =====================================================

CREATE POLICY sessions_backend_select
ON public.sessions
FOR SELECT
TO app_backend
USING (
    EXISTS (
        SELECT 1
        FROM public.matches m
        WHERE m.id = sessions.match_id
          AND (
              m.user1_id = public.current_app_user_id()
              OR m.user2_id = public.current_app_user_id()
          )
    )
);

CREATE POLICY sessions_backend_insert
ON public.sessions
FOR INSERT
TO app_backend
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.matches m
        WHERE m.id = sessions.match_id
          AND (
              m.user1_id = public.current_app_user_id()
              OR m.user2_id = public.current_app_user_id()
          )
    )
);

CREATE POLICY sessions_backend_update
ON public.sessions
FOR UPDATE
TO app_backend
USING (
    EXISTS (
        SELECT 1
        FROM public.matches m
        WHERE m.id = sessions.match_id
          AND (
              m.user1_id = public.current_app_user_id()
              OR m.user2_id = public.current_app_user_id()
          )
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.matches m
        WHERE m.id = sessions.match_id
          AND (
              m.user1_id = public.current_app_user_id()
              OR m.user2_id = public.current_app_user_id()
          )
    )
);

CREATE POLICY sessions_backend_delete
ON public.sessions
FOR DELETE
TO app_backend
USING (
    EXISTS (
        SELECT 1
        FROM public.matches m
        WHERE m.id = sessions.match_id
          AND (
              m.user1_id = public.current_app_user_id()
              OR m.user2_id = public.current_app_user_id()
          )
    )
);


-- =====================================================
-- 11. STUDY GROUPS POLICIES
-- =====================================================

CREATE POLICY study_groups_backend_select
ON public.study_groups
FOR SELECT
TO app_backend
USING (
    created_by = public.current_app_user_id()
    OR public.is_study_group_member(id)
);

CREATE POLICY study_groups_backend_insert
ON public.study_groups
FOR INSERT
TO app_backend
WITH CHECK (created_by = public.current_app_user_id());

CREATE POLICY study_groups_backend_update
ON public.study_groups
FOR UPDATE
TO app_backend
USING (created_by = public.current_app_user_id())
WITH CHECK (created_by = public.current_app_user_id());

CREATE POLICY study_groups_backend_delete
ON public.study_groups
FOR DELETE
TO app_backend
USING (created_by = public.current_app_user_id());


-- =====================================================
-- 12. STUDY REQUESTS POLICIES
-- =====================================================

CREATE POLICY study_requests_backend_select
ON public.study_requests
FOR SELECT
TO app_backend
USING (
    is_active = true
    OR user_id = public.current_app_user_id()
);

CREATE POLICY study_requests_backend_insert
ON public.study_requests
FOR INSERT
TO app_backend
WITH CHECK (user_id = public.current_app_user_id());

CREATE POLICY study_requests_backend_update
ON public.study_requests
FOR UPDATE
TO app_backend
USING (user_id = public.current_app_user_id())
WITH CHECK (user_id = public.current_app_user_id());

CREATE POLICY study_requests_backend_delete
ON public.study_requests
FOR DELETE
TO app_backend
USING (user_id = public.current_app_user_id());


-- =====================================================
-- 13. USER COURSES POLICIES
-- =====================================================

CREATE POLICY user_courses_backend_all
ON public.user_courses
FOR ALL
TO app_backend
USING (user_id = public.current_app_user_id())
WITH CHECK (user_id = public.current_app_user_id());


-- =====================================================
-- 14. USERS POLICIES
-- =====================================================

CREATE POLICY users_backend_select
ON public.users
FOR SELECT
TO app_backend
USING (true);

CREATE POLICY users_backend_insert
ON public.users
FOR INSERT
TO app_backend
WITH CHECK (id = public.current_app_user_id());

CREATE POLICY users_backend_update
ON public.users
FOR UPDATE
TO app_backend
USING (id = public.current_app_user_id())
WITH CHECK (id = public.current_app_user_id());

CREATE POLICY users_backend_delete
ON public.users
FOR DELETE
TO app_backend
USING (id = public.current_app_user_id());


-- =====================================================
-- END OF RLS CONFIGURATION
-- =====================================================
