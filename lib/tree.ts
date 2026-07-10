import type { PageSummary, TreeNode } from "./types";

/**
 * Builds a folder tree from the flat pages list using parent_id.
 * Orphaned pages (parent deleted) surface at the root rather than vanishing.
 */
export function buildTree(pages: PageSummary[]): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  for (const page of pages) {
    byId.set(page.id, { page, children: [] });
  }

  const roots: TreeNode[] = [];
  for (const node of byId.values()) {
    const parent = node.page.parent_id ? byId.get(node.page.parent_id) : null;
    if (parent && parent !== node) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.page.title.localeCompare(b.page.title));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);

  return roots;
}
