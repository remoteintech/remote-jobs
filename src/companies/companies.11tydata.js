/**
 * Computed data for company pages
 * Automatically generates meta descriptions from company blurb
 * Dates (addedAt/updatedAt) are read directly from frontmatter
 */

export default {
  eleventyComputed: {
    description: (data) => {
      // Only compute if no description already set
      if (data.description) return data.description;

      // Get the raw markdown content
      const content = data.page?.rawInput || '';
      if (!content) return '';

      // Try to find content after "## Company blurb" heading
      const blurbMatch = content.match(/##\s*Company\s*blurb\s*\n+([\s\S]*?)(?=\n##|$)/i);

      let text = '';
      if (blurbMatch) {
        text = blurbMatch[1];
      } else {
        // Fallback: get first paragraph after frontmatter
        const afterFrontmatter = content.replace(/^---[\s\S]*?---\s*/, '').trimStart();
        const firstPara = afterFrontmatter.match(/^([^\n#]+)/);
        if (firstPara) {
          text = firstPara[1];
        }
      }

      if (!text) return '';

      // Clean up markdown
      text = text
        .replace(/^#{1,6}\s+/gm, '')               // Strip Markdown heading markers
        .replace(/^\s*>\s?/gm, '')                // Strip blockquote markers
        .replace(/<(https?:\/\/[^>]+)>/g, '$1')   // <https://url> -> https://url
        .replace(/<!--[\s\S]*?-->/g, '')          // Strip HTML comments
        .replace(/<\/?[a-z][^>]*>/gi, '')         // Strip HTML tags, but not "<50"
        .replace(/&lt;/g, '<')                    // Decode entities, which get escaped again
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')                   // Last, so nothing is decoded twice
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')  // [text](url) -> text
        .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')  // [text][ref] -> text
        .replace(/\\([\[\]])/g, '$1')              // \[ -> [
        .replace(/[*_`]/g, '')                     // Remove *, _, `
        .replace(/\n+/g, ' ')                      // Newlines to spaces
        .replace(/\s+/g, ' ')                      // Multiple spaces to single
        .trim();

      // Truncate to ~155 chars for meta description
      const maxLength = 155;
      if (text.length <= maxLength) {
        return text;
      }

      // Try to cut at sentence boundary
      const truncated = text.substring(0, maxLength);
      const lastPeriod = truncated.lastIndexOf('.');
      const lastSpace = truncated.lastIndexOf(' ');

      if (lastPeriod > maxLength * 0.5) {
        return truncated.substring(0, lastPeriod + 1);
      } else if (lastSpace > 0) {
        return truncated.substring(0, lastSpace) + '...';
      }

      return truncated + '...';
    }
  }
};
