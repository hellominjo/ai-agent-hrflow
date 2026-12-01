export function normalizeMarkdown(
  content: string
): string {
  return content.replace(
    /(\*\*[^*\n]+[)\]」』])\*\*(?=[가-힣])/g,
    "$1** "
  );
}