-- Tightens who can read and change what. Run it after deploying the code from
-- the same change: older code still writes some of these tables directly.
-- It changes rules, not records, apart from removing duplicate org-wide roles,
-- and can be run again. What the app writes with the service role is unaffected.

-- ---------------------------------------------------------------------------
-- 1. Who is who
-- ---------------------------------------------------------------------------

-- Corporate officers work on org-wide events only; they are not admins.
CREATE OR REPLACE FUNCTION public.is_org_admin(uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.get_user_roles(uid) r
    WHERE r.role IN ('board_of_director', 'program_administrator')
  );
$$;

-- Program administrators manage every chapter, as the app has always assumed.
CREATE OR REPLACE FUNCTION public.can_manage_chapter(uid uuid, target_chapter_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_org_admin(uid)
    OR public.has_chapter_role(uid, target_chapter_id,
         ARRAY['chapter_officer', 'chapter_president']::public.app_role[]);
$$;

CREATE OR REPLACE FUNCTION public.can_view_donations(uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_board(uid);
$$;

CREATE OR REPLACE FUNCTION public.can_manage_donations(uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_board(uid);
$$;

-- A tutor counts as assigned only while they still hold the tutor role in the
-- student's own chapter.
CREATE OR REPLACE FUNCTION public.is_assigned_tutor(uid uuid, target_student_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_tutor_assignments sta
    JOIN public.students s ON s.id = sta.student_id AND s.chapter_id = sta.chapter_id
    JOIN public.user_roles ur ON ur.user_id = sta.tutor_user_id
      AND ur.role = 'tutor' AND ur.status = 'active' AND ur.chapter_id = s.chapter_id
    WHERE sta.student_id = target_student_id
      AND sta.tutor_user_id = uid
      AND sta.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.student_in_chapter(target_student_id uuid, target_chapter_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.id = target_student_id AND s.chapter_id = target_chapter_id
  );
$$;

-- ---------------------------------------------------------------------------
-- 2. Roles
-- ---------------------------------------------------------------------------

-- NULL chapters never collide in the original UNIQUE, so an org-wide role
-- could exist twice and survive being removed once.
DELETE FROM public.user_roles
WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER (
      PARTITION BY user_id, role ORDER BY (status = 'active') DESC, created_at, id
    ) AS n
    FROM public.user_roles
    WHERE chapter_id IS NULL
  ) ranked
  WHERE n > 1
);
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_org_unique
  ON public.user_roles (user_id, role) WHERE chapter_id IS NULL;

-- ---------------------------------------------------------------------------
-- 3. Profiles and families
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS profiles_email_lower_idx ON public.profiles (lower(email));

-- Sign-up details come from the browser: trim them, and ignore a chapter id
-- that isn't one instead of failing the whole sign-up.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_details jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_chapter_id uuid;
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, email)
  VALUES (
    NEW.id,
    left(COALESCE(
      NULLIF(btrim(v_details ->> 'full_name'), ''),
      NULLIF(btrim(v_details ->> 'name'), ''),
      split_part(NEW.email, '@', 1)
    ), 120),
    left(NULLIF(btrim(v_details ->> 'phone'), ''), 40),
    NEW.email
  );

  IF v_details ->> 'signup_type' = 'parent' THEN
    SELECT c.id INTO v_chapter_id
    FROM public.chapters c
    WHERE c.id::text = v_details ->> 'chapter_id' AND c.status = 'active';

    IF FOUND THEN
      INSERT INTO public.user_roles (user_id, chapter_id, role, status)
      VALUES (NEW.id, v_chapter_id, 'student_parent', 'active');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Members see other people's names through the app, which leaves out their
-- phone, private email and sign-up note.
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS students_select ON public.students;
CREATE POLICY students_select ON public.students FOR SELECT TO authenticated
  USING (
    parent_user_id = auth.uid()
    OR public.can_manage_chapter(auth.uid(), chapter_id)
    OR public.is_assigned_tutor(auth.uid(), id)
  );

-- Whether a family asked for financial aid is for leaders' exports only.
REVOKE SELECT ON public.students FROM anon, authenticated;
GRANT SELECT (id, parent_user_id, chapter_id, first_name, last_name, instrument, skill_level,
              status, reviewed_by, reviewed_at, created_at)
  ON public.students TO authenticated;

-- ---------------------------------------------------------------------------
-- 4. Tutoring
-- ---------------------------------------------------------------------------

-- A tutor's own rows count only while they still tutor in that chapter.
CREATE OR REPLACE FUNCTION public.still_tutors(uid uuid, tutor uuid, target_student_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT uid = tutor AND EXISTS (
    SELECT 1 FROM public.students s
    JOIN public.user_roles ur ON ur.chapter_id = s.chapter_id
    WHERE s.id = target_student_id AND ur.user_id = uid
      AND ur.role = 'tutor' AND ur.status = 'active'
  );
$$;

-- Written so the database decides once per query, not once per row.
DROP POLICY IF EXISTS lessons_select ON public.lessons;
CREATE POLICY lessons_select ON public.lessons FOR SELECT TO authenticated
  USING (
    (SELECT public.is_org_admin(auth.uid()))
    OR student_id IN (SELECT s.id FROM public.students s)
    OR (tutor_user_id = (SELECT auth.uid())
        AND public.still_tutors((SELECT auth.uid()), tutor_user_id, student_id))
  );
DROP POLICY IF EXISTS practice_logs_select ON public.practice_logs;
CREATE POLICY practice_logs_select ON public.practice_logs FOR SELECT TO authenticated
  USING (
    (SELECT public.is_org_admin(auth.uid()))
    OR student_id IN (SELECT s.id FROM public.students s)
  );

DROP POLICY IF EXISTS lesson_logs_select ON public.lesson_logs;
CREATE POLICY lesson_logs_select ON public.lesson_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id));

DROP POLICY IF EXISTS assignments_select ON public.assignments;
CREATE POLICY assignments_select ON public.assignments FOR SELECT TO authenticated
  USING (public.can_access_student(auth.uid(), student_id)
         OR public.still_tutors(auth.uid(), tutor_user_id, student_id));

DROP POLICY IF EXISTS lesson_requests_insert ON public.lesson_requests;
CREATE POLICY lesson_requests_insert ON public.lesson_requests FOR INSERT TO authenticated
  WITH CHECK (
    parent_user_id = auth.uid()
    AND requested_start > now()
    AND public.is_student_parent(auth.uid(), student_id)
    AND public.student_in_chapter(student_id, chapter_id)
    AND public.is_assigned_tutor(tutor_user_id, student_id)
  );
DROP POLICY IF EXISTS tutor_availability_select ON public.tutor_availability;
CREATE POLICY tutor_availability_select ON public.tutor_availability FOR SELECT TO authenticated
  USING (tutor_user_id = auth.uid() OR public.can_manage_chapter(auth.uid(), chapter_id));

-- ---------------------------------------------------------------------------
-- 5. Messages: no edits, no backdating, no posting after leaving
-- ---------------------------------------------------------------------------

-- A tutor and a parent may write to each other only while the tutor teaches
-- one of the parent's children, or while either also leads the chapter.
CREATE OR REPLACE FUNCTION public.can_exchange_messages(uid uuid, other uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH roles AS (
    SELECT user_id, array_agg(role::text) AS held
    FROM public.user_roles
    WHERE user_id IN (uid, other) AND status = 'active'
    GROUP BY user_id
  )
  SELECT EXISTS (SELECT 1 FROM roles WHERE user_id = uid)
    AND (
      NOT EXISTS (SELECT 1 FROM roles WHERE 'student_parent' = ANY (held))
      OR EXISTS (
        SELECT 1 FROM roles
        WHERE held && ARRAY['chapter_officer', 'chapter_president', 'corporate_officer',
                            'program_administrator', 'board_of_director']
      )
      OR EXISTS (
        SELECT 1 FROM public.students s
        WHERE (s.parent_user_id = uid AND public.is_assigned_tutor(other, s.id))
           OR (s.parent_user_id = other AND public.is_assigned_tutor(uid, s.id))
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_post_message(uid uuid, target_conversation_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_conversation_member(uid, target_conversation_id)
    AND NOT EXISTS (
      SELECT 1 FROM public.conversation_members m
      WHERE m.conversation_id = target_conversation_id
        AND m.user_id <> uid
        AND NOT public.can_exchange_messages(uid, m.user_id)
    )
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = target_conversation_id
        AND (c.conversation_type <> 'tutor_student'
             OR public.is_assigned_tutor(c.tutor_user_id, c.student_id))
    );
$$;

DROP POLICY IF EXISTS messages_insert ON public.messages;
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.can_post_message(auth.uid(), conversation_id));

DROP POLICY IF EXISTS messages_select ON public.messages;
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated
  USING (
    (SELECT public.is_org_admin(auth.uid()))
    OR conversation_id IN (
      SELECT m.conversation_id FROM public.conversation_members m
      WHERE m.user_id = (SELECT auth.uid()))
    OR conversation_id IN (
      SELECT c.id FROM public.conversations c
      JOIN public.user_roles ur ON ur.chapter_id = c.chapter_id
      WHERE ur.user_id = (SELECT auth.uid()) AND ur.status = 'active'
        AND ur.role = 'chapter_president')
  );

-- Two people without a chapter (board members, say) can still talk.
ALTER TABLE public.conversations ALTER COLUMN chapter_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.bump_conversation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS messages_bump_conversation ON public.messages;
CREATE TRIGGER messages_bump_conversation AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.bump_conversation();

-- ---------------------------------------------------------------------------
-- 6. Events
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.can_manage_event_scope(uid uuid, target_chapter_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN target_chapter_id IS NULL THEN public.is_org_admin(uid) OR public.is_corporate_officer(uid)
    ELSE public.can_manage_chapter(uid, target_chapter_id)
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_manage_event(uid uuid, target_event_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = target_event_id AND public.can_manage_event_scope(uid, e.chapter_id)
  );
$$;

DROP POLICY IF EXISTS events_select ON public.events;
CREATE POLICY events_select ON public.events FOR SELECT TO authenticated
  USING (
    public.can_manage_event_scope(auth.uid(), chapter_id)
    OR (status IN ('published', 'completed')
        AND (chapter_id IS NULL OR public.is_chapter_member(auth.uid(), chapter_id)))
  );
DROP POLICY IF EXISTS event_rsvps_select ON public.event_rsvps;
CREATE POLICY event_rsvps_select ON public.event_rsvps FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.can_manage_event(auth.uid(), event_id));
-- The events lookup runs under the member's own rules, so only events they can
-- see and that are open accept an RSVP.
DROP POLICY IF EXISTS event_rsvps_insert ON public.event_rsvps;
CREATE POLICY event_rsvps_insert ON public.event_rsvps FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.user_roles ur
                WHERE ur.user_id = auth.uid() AND ur.status = 'active')
    AND EXISTS (SELECT 1 FROM public.events e
                WHERE e.id = event_id AND e.status = 'published' AND e.ends_at > now())
  );
DROP POLICY IF EXISTS event_rsvps_update ON public.event_rsvps;
CREATE POLICY event_rsvps_update ON public.event_rsvps FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.user_roles ur
                WHERE ur.user_id = auth.uid() AND ur.status = 'active')
    AND EXISTS (SELECT 1 FROM public.events e
                WHERE e.id = event_id AND e.status = 'published' AND e.ends_at > now())
  );
DROP TRIGGER IF EXISTS event_rsvps_capacity_guard ON public.event_rsvps;
CREATE TRIGGER event_rsvps_capacity_guard
  BEFORE INSERT OR UPDATE OF status, event_id ON public.event_rsvps
  FOR EACH ROW EXECUTE FUNCTION public.enforce_event_capacity();

DROP POLICY IF EXISTS event_attendance_select ON public.event_attendance;
CREATE POLICY event_attendance_select ON public.event_attendance FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.can_manage_event(auth.uid(), event_id));

-- ---------------------------------------------------------------------------
-- 7. Volunteer hours, donations and the audit log
-- ---------------------------------------------------------------------------

-- Reviewing goes through the app, which also issues the certificate.
DROP POLICY IF EXISTS volunteer_hours_update ON public.volunteer_hours;
CREATE POLICY volunteer_hours_update ON public.volunteer_hours FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND status = 'pending')
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

-- Donations are the board's business, in the log as well.
DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT TO authenticated
  USING (
    public.can_view_audit_logs(auth.uid())
    AND (action::text NOT LIKE 'donation\_%' OR public.is_board(auth.uid()))
  );

DROP POLICY IF EXISTS audit_logs_insert ON public.audit_logs;
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (
    public.can_write_audit_logs(auth.uid())
    AND actor_user_id = auth.uid()
    AND action = 'audit_note'
  );

-- ---------------------------------------------------------------------------
-- 8. Everything else is written by the app only
-- ---------------------------------------------------------------------------

-- The app checks more than a row rule can: consents, times, files, who is told.
-- What members may still write from their own session is listed here, by column.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT INSERT (conversation_id, sender_id, body), UPDATE (deleted_at) ON public.messages TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT INSERT (user_id, chapter_id, category, hours, activity_date, description, status),
  UPDATE (category, hours, activity_date, description), DELETE ON public.volunteer_hours TO authenticated;
GRANT INSERT (student_id, logged_by, minutes, practiced_on, notes), DELETE ON public.practice_logs TO authenticated;
GRANT INSERT (tutor_user_id, chapter_id, day_of_week, start_time, end_time), DELETE
  ON public.tutor_availability TO authenticated;
GRANT INSERT (chapter_id, student_id, parent_user_id, tutor_user_id, availability_id,
  requested_start, requested_end, note), UPDATE (status) ON public.lesson_requests TO authenticated;
GRANT INSERT (event_id, user_id, status), UPDATE (status) ON public.event_rsvps TO authenticated;
GRANT INSERT (actor_user_id, action, entity_type, entity_id, chapter_id, summary, metadata)
  ON public.audit_logs TO authenticated;
GRANT INSERT (name, slug, city, state, status), UPDATE (name, slug, city, state, status)
  ON public.chapters TO authenticated;

-- Rules for writes that are no longer possible.
DO $$
DECLARE p record;
BEGIN
  FOR p IN
    SELECT tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      AND tablename IN (
        'announcements', 'applicants', 'assignments', 'certificates', 'conversations',
        'conversation_members', 'donations', 'event_attendance', 'events', 'guardian_consents',
        'lesson_logs', 'lessons', 'profiles', 'resources', 'student_tutor_assignments',
        'students', 'user_roles'
      )
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END;
$$;
DROP POLICY IF EXISTS event_rsvps_delete ON public.event_rsvps;
DROP POLICY IF EXISTS lesson_requests_update_tutor ON public.lesson_requests;
DROP POLICY IF EXISTS practice_logs_update ON public.practice_logs;
DROP POLICY IF EXISTS tutor_availability_update ON public.tutor_availability;

-- The same limits the app has. NOT VALID leaves older rows alone.
ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_body_max;
ALTER TABLE public.messages ADD CONSTRAINT messages_body_max
  CHECK (char_length(body) <= 4000) NOT VALID;
ALTER TABLE public.practice_logs DROP CONSTRAINT IF EXISTS practice_logs_sane;
ALTER TABLE public.practice_logs ADD CONSTRAINT practice_logs_sane
  CHECK (minutes <= 1440 AND char_length(notes) <= 5000) NOT VALID;

-- One open application of each type. Skipped while old duplicates exist:
-- close the extras in the portal, then run this file again.
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS applicants_one_open
    ON public.applicants (converted_user_id, type) WHERE stage IN ('interested', 'applied');
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'applicants_one_open was not created: someone has two open applications.';
END;
$$;

-- Two board members removing each other at once must not leave nobody.
CREATE OR REPLACE FUNCTION public.keep_a_board_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.role = 'board_of_director' AND OLD.status = 'active'
     AND (TG_OP = 'DELETE' OR NEW.role <> OLD.role OR NEW.status <> 'active')
  THEN
    PERFORM pg_advisory_xact_lock(hashtext('board_of_director'));
    IF NOT EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE role = 'board_of_director' AND status = 'active' AND id <> OLD.id
    ) THEN
      RAISE EXCEPTION 'The last board member cannot be removed';
    END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
DROP TRIGGER IF EXISTS user_roles_keep_board ON public.user_roles;
CREATE TRIGGER user_roles_keep_board BEFORE DELETE OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.keep_a_board_member();

-- ---------------------------------------------------------------------------
-- 9. Helper functions are not a public API
-- ---------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.get_auth_user_id_by_email(text);

-- Members can look up their own roles only.
CREATE OR REPLACE FUNCTION public.get_user_roles(uid uuid)
RETURNS TABLE (role public.app_role, chapter_id uuid, status public.role_status)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ur.role, ur.chapter_id, ur.status
  FROM public.user_roles ur
  WHERE ur.user_id = uid AND ur.status = 'active' AND uid = auth.uid();
$$;

DO $$
DECLARE f regprocedure;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.prosecdef
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f);
  END LOOP;
END;
$$;

-- New tables and functions start closed: later migrations must grant access.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- 10. Indexes for lookups the app makes often
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS assignments_tutor_idx ON public.assignments (tutor_user_id);
CREATE INDEX IF NOT EXISTS resources_student_idx ON public.resources (student_id);
CREATE INDEX IF NOT EXISTS student_tutor_assignments_chapter_idx ON public.student_tutor_assignments (chapter_id);
CREATE INDEX IF NOT EXISTS lesson_requests_student_idx ON public.lesson_requests (student_id);
CREATE INDEX IF NOT EXISTS conversations_tutor_idx ON public.conversations (tutor_user_id);
CREATE INDEX IF NOT EXISTS messages_sender_idx ON public.messages (sender_id);

-- ---------------------------------------------------------------------------
-- 11. Resource uploads: up to 25 MB, and sheet music in MusicXML
-- ---------------------------------------------------------------------------

UPDATE storage.buckets SET file_size_limit = 26214400 WHERE id = 'resources';
-- No list means every type is allowed, so leave that alone.
UPDATE storage.buckets
SET allowed_mime_types = ARRAY(
  SELECT DISTINCT unnest(allowed_mime_types || ARRAY[
    'application/vnd.recordare.musicxml+xml',
    'application/vnd.recordare.musicxml'
  ])
)
WHERE id = 'resources' AND allowed_mime_types IS NOT NULL;
