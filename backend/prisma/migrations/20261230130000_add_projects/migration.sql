CREATE TABLE "projects" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "system_prompt" TEXT NOT NULL DEFAULT '',
    "default_provider" VARCHAR(50),
    "default_model" VARCHAR(255),
    "color" VARCHAR(32),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_documents" (
    "project_id" INTEGER NOT NULL,
    "document_id" INTEGER NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_documents_pkey" PRIMARY KEY ("project_id","document_id")
);

ALTER TABLE "conversations" ADD COLUMN "project_id" INTEGER;

CREATE UNIQUE INDEX "uq_projects_user_name" ON "projects"("user_id", "name");
CREATE INDEX "idx_projects_user_updated" ON "projects"("user_id", "updated_at" DESC);
CREATE INDEX "idx_project_documents_doc_id" ON "project_documents"("document_id");
CREATE INDEX "idx_conversations_user_project" ON "conversations"("user_id", "project_id");

ALTER TABLE "projects"
    ADD CONSTRAINT "projects_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_documents"
    ADD CONSTRAINT "project_documents_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_documents"
    ADD CONSTRAINT "project_documents_document_id_fkey"
    FOREIGN KEY ("document_id") REFERENCES "documents"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "conversations"
    ADD CONSTRAINT "conversations_project_id_fkey"
    FOREIGN KEY ("project_id") REFERENCES "projects"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
