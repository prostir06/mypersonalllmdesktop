CREATE INDEX IF NOT EXISTS "idx_documents_user_created" ON "documents"("user_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_documents_status_created" ON "documents"("status", "created_at");
CREATE INDEX IF NOT EXISTS "idx_user_prompts_user_pinned_created" ON "user_prompts"("user_id", "is_pinned", "created_at" DESC);
