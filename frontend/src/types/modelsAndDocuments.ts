export interface ModelRecord {
  id: string | number;
  user_id?: string | number | null;
  name: string;
  model_id: string;
  description?: string | null;
  provider: string;
  temperature?: number;
  max_tokens?: number;
  is_default?: boolean;
  created_at?: string;
  /** From catalog / server capability map — prefer over name heuristics. */
  supports_vision?: boolean;
  supports_tools?: boolean;
}

export interface ModelCreatePayload {
  name: string;
  modelId: string;
  description?: string;
  temperature?: number;
  maxTokens?: number;
  provider?: string;
}

export interface ModelUpdatePayload {
  name?: string;
  description?: string;
  temperature?: number;
  maxTokens?: number;
  provider?: string;
}

/** Remote Ollama discovery rows (Settings maps to value/label). */
export interface RemoteModelOption {
  id?: string;
  name?: string;
  value?: string;
  label?: string;
  supports_vision?: boolean;
  supports_tools?: boolean;
  [key: string]: unknown;
}

export interface RemoteModelItem {
  id: string;
  name: string;
  supports_vision?: boolean;
  supports_tools?: boolean;
}

export interface CatalogModelItem {
  id?: string | number;
  name: string;
  model_id: string;
  provider: string;
  supports_vision?: boolean;
  supports_tools?: boolean;
  [key: string]: unknown;
}

export interface DocumentRecord {
  id: string | number;
  filename?: string;
  original_name?: string;
  status?: 'pending' | 'ready' | 'failed' | string;
  chunks_count?: number;
  file_size?: number;
  failure_reason?: string;
  has_embeddings?: boolean;
  embeddings_count?: number;
  embedding_provider?: 'openai' | 'ollama' | null;
  needs_reindex?: boolean;
  [key: string]: unknown;
}

export interface DocumentChunkRecord {
  chunk_index: number;
  content: string;
}

export interface DocumentStatusResponse {
  items: Array<
    Pick<
      DocumentRecord,
      'id' | 'filename' | 'status' | 'failure_reason' | 'has_embeddings'
    >
  >;
}

export interface DocumentUploadResponse {
  document: DocumentRecord;
  status?: string;
  chunksCount?: number;
  message?: string;
}

export interface DocumentDeleteResponse {
  success: boolean;
  message?: string;
}

export interface DocumentContentResponse {
  id: number;
  filename: string;
  file_type?: string | null;
  content: string;
}
