import type MarkdownIt from 'markdown-it';

/**
 * Turns ```mermaid fences into <MermaidDiagram> components. The source is URI-encoded into a
 * prop so Vue's template compiler never sees mermaid syntax (braces, pipes, quotes).
 * An optional title after the language (```mermaid Booking race) becomes the figure caption.
 */
export function mermaidFences(md: MarkdownIt): void {
  const fallback = md.renderer.rules.fence!;
  md.renderer.rules.fence = (tokens, index, options, env, self) => {
    const token = tokens[index];
    const [language, ...rest] = token.info.trim().split(/\s+/);
    if (language !== 'mermaid') return fallback(tokens, index, options, env, self);
    const code = encodeURIComponent(token.content);
    const caption = md.utils.escapeHtml(rest.join(' '));
    return `<MermaidDiagram code="${code}" caption="${caption}" />`;
  };
}
