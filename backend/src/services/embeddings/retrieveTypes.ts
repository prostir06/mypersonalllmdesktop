export type RelevantChunk = {
  content: string;
  filename: string;
  similarity?: number;
  document_id?: number;
  chunk_index?: number;
};

export type VectorRow = {
  chunk_id: number;
  document_id?: number;
  chunk_index?: number;
  content: string;
  filename: string;
  similarity: number;
};

export type FtsRow = {
  chunk_id: number;
  document_id?: number;
  chunk_index?: number;
  content: string;
  filename: string;
  rank: number;
};
