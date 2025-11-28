-- 12. Trigger: enforce "Only members with can_invite permission in a project are allowed to create Invitations"
--    We will allow the project creator (projects.created_by) to invite as well.

CREATE OR REPLACE FUNCTION enforce_inviter_has_permission() RETURNS TRIGGER AS $$
DECLARE
  can_invite_flag BOOLEAN;
  project_creator_id BIGINT;
BEGIN
  -- get project creator
  SELECT created_by INTO project_creator_id FROM projects WHERE project_id = NEW.project_id;
  IF project_creator_id = NEW.invited_by THEN
    RETURN NEW; -- project creator allowed
  END IF;

  -- check project_members table for can_invite
  SELECT can_invite INTO can_invite_flag
    FROM ProjectMember
    WHERE project_id = NEW.project_id AND user_id = NEW.invited_by
    LIMIT 1;

  IF NOT FOUND OR coalesce(can_invite_flag, false) = false THEN
    RAISE EXCEPTION 'Inviter (user % ) does not have permission to invite to project %', NEW.invited_by, NEW.project_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_inviter_permission
  BEFORE INSERT ON invitations
  FOR EACH ROW
  EXECUTE FUNCTION enforce_inviter_has_permission();