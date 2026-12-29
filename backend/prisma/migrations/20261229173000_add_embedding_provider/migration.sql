ALTER TABLE "user_settings" ADD COLUMN IF NOT EXISTS "embedding_provider" VARCHAR(20) NOT NULL DEFAULT 'auto';
