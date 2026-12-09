import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import BlogCard, { BlogMeta } from '../components/blogs/BlogCard';
import ContentImage from '../components/ui/ContentImage';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StatusState';
import { blogService } from '../services/blogService';
import ArticleContent from '../components/blogs/ArticleContent';

export default function BlogDetails() {
  const { slug } = useParams();
  const [result, setResult] = useState({});
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    blogService.get(slug, controller.signal).then((item) => {
      if (!controller.signal.aborted) setResult({ slug, retry, item });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ slug, retry, error });
    });
    return () => controller.abort();
  }, [slug, retry]);

  const blog = result.item;
  return <div className="page journal">
    <Link className="back-link" to="/blogs">Back to Travel Journal</Link>
    {result.slug !== slug || result.retry !== retry ? <LoadingSkeleton count={1} label="Loading article" /> :
      result.error?.status === 404 ? <EmptyState title="Article unavailable" message="This article may have moved or been unpublished." /> :
      result.error ? <ErrorState message={result.error.message} onRetry={() => setRetry((value) => value + 1)} /> :
      <><article>
        <header className="page-heading">
          {blog.category && <Link className="eyebrow" to={`/blogs?category=${encodeURIComponent(blog.category)}`}>{blog.category}</Link>}
          <h1>{blog.title}</h1>
          {blog.excerpt && <p>{blog.excerpt}</p>}
          <BlogMeta blog={blog} />
        </header>
        <div className="detail-hero"><ContentImage src={blog.img} alt={blog.img ? `Cover image for ${blog.title}` : ''} eager /></div>
        <ArticleContent content={blog.content} />
        {blog.place?.slug && <Link to={`/destinations/${encodeURIComponent(blog.place.slug)}`}>Explore {blog.place.name}</Link>}
      </article>
      {blog.related.length > 0 && <section className="section">
        <div className="section-heading"><h2>Related articles</h2></div>
        <div className="card-grid card-grid--three">{blog.related.map((item) => <BlogCard key={item._id} blog={item} />)}</div>
      </section>}</>}
  </div>;
}
