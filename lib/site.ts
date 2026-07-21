export const displayName =
  process.env.NEXT_PUBLIC_DISPLAY_NAME || "My Wiki";

export const siteTitle = displayName.endsWith("Wiki")
  ? displayName
  : `${displayName}'s Wiki`;
