export function closeOpenMarkdownFences(markdown: string) {
  const fenceCount = (markdown.match(/```/g) ?? []).length;
  if (fenceCount % 2 === 0) return markdown;
  return `${markdown}\n\`\`\``;
}

export function generateConversationTitle(prompt: string) {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New conversation';
  if (cleaned.length <= 52) return cleaned;
  return `${cleaned.slice(0, 49).trimEnd()}…`;
}
