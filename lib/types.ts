export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  parent_id: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export type PageSummary = Omit<Page, "content">;

export interface TreeNode {
  page: PageSummary;
  children: TreeNode[];
}

export type BlockType =
  | "p"
  | "h1"
  | "h2"
  | "h3"
  | "bullet"
  | "numbered"
  | "code"
  | "image"
  | "divider"
  | "callout"
  | "quote";

export interface Block {
  id: string;
  type: BlockType;
  content: string;
  /** language for code blocks */
  lang?: string;
  /** alt text for image blocks (content holds the URL) */
  alt?: string;
}

export interface SearchResult {
  id: string;
  slug: string;
  title: string;
  snippet: string;
  is_public: boolean;
}
