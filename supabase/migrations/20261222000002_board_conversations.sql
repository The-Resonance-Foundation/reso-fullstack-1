-- A conversation between board members, past ones included, is for the board only.
-- It stays that way when one of the accounts is deleted.
CREATE OR REPLACE FUNCTION public.is_board_conversation(target_conversation_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = target_conversation_id AND c.conversation_type = 'direct')
    AND (SELECT count(*) > 0 AND bool_and(EXISTS (
           SELECT 1 FROM public.user_roles ur
           WHERE ur.user_id = m.user_id AND ur.role = 'board_of_director'))
         FROM public.conversation_members m
         WHERE m.conversation_id = target_conversation_id);
$$;

CREATE OR REPLACE FUNCTION public.can_access_conversation(uid uuid, target_conversation_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_conversation_member(uid, target_conversation_id)
    OR public.is_board(uid)
    OR (EXISTS (
          SELECT 1 FROM public.conversations c
          WHERE c.id = target_conversation_id
            AND public.can_audit_message_threads(uid, c.chapter_id))
        AND NOT public.is_board_conversation(target_conversation_id));
$$;

REVOKE EXECUTE ON FUNCTION public.is_board_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_board_conversation(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS messages_select ON public.messages;
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated
  USING (
    (SELECT public.is_board(auth.uid()))
    OR conversation_id IN (
      SELECT m.conversation_id FROM public.conversation_members m
      WHERE m.user_id = (SELECT auth.uid()))
    OR ((SELECT public.is_org_admin(auth.uid()))
        AND NOT public.is_board_conversation(conversation_id))
    -- The conversations a president can see already leave out the board's own.
    OR conversation_id IN (
      SELECT c.id FROM public.conversations c
      JOIN public.user_roles ur ON ur.chapter_id = c.chapter_id
      WHERE ur.user_id = (SELECT auth.uid()) AND ur.status = 'active'
        AND ur.role = 'chapter_president')
  );
