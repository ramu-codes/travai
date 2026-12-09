import DOMPurify from 'dompurify';
import { marked } from 'marked';

export default function ArticleContent({ content }) {
  if (!content?.trim()) return null;
  const html = /^\s*<[a-z][\s\S]*?>/i.test(content) ? content : marked.parse(content, { breaks: true });
  const safeHtml = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['form', 'input', 'button', 'style', 'iframe'],
    FORBID_ATTR: ['style'],
    SANITIZE_NAMED_PROPS: true,
  });
  return <div className="journal-content" dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
