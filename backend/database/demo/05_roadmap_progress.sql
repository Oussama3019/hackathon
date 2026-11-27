-- Starting state for Alex, applied after the roadmap service generates the tasks.
UPDATE user_tasks
SET status = 'done', completed_at = :hours_ago_120
WHERE profile_id = :profile_alex
  AND template_id = (SELECT id FROM task_templates WHERE key = 'confirm_admission');

UPDATE user_tasks
SET status = 'in_progress'
WHERE profile_id = :profile_alex
  AND template_id = (SELECT id FROM task_templates WHERE key = 'visa_documents');
