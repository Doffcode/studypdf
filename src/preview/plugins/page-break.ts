import type MarkdownIt from 'markdown-it';

export default function pageBreakPlugin(md: MarkdownIt): void {
  // Block rule to recognize manual page break markers:
  // \pagebreak, \newpage, <!-- pagebreak -->, <!-- newpage -->, [pagebreak], [newpage]
  md.block.ruler.before('hr', 'page_break', (state, startLine, _endLine, silent) => {
    const start = state.bMarks[startLine]! + state.tShift[startLine]!;
    const max = state.eMarks[startLine]!;
    const line = state.src.slice(start, max).trim();

    if (
      line === '\\pagebreak' ||
      line === '\\newpage' ||
      /^<!--\s*(pagebreak|newpage)\s*-->$/i.test(line) ||
      /^\[(pagebreak|newpage)\]$/i.test(line)
    ) {
      if (silent) return true;
      state.line = startLine + 1;
      const token = state.push('page_break', 'div', 0);
      token.map = [startLine, state.line];
      token.markup = line;
      return true;
    }
    return false;
  });

  md.renderer.rules['page_break'] = () =>
    '<div class="page-break" data-page-break="true"></div>\n';
}
