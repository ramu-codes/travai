import { Link } from 'react-router';
import ContentImage from '../ui/ContentImage';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function BlogMeta({ blog }) {
  const date = blog.createdAt && new Date(blog.createdAt);
  return <div className="journal-meta">
    {blog.author && <span>{blog.author}</span>}
    {date && Number.isFinite(date.valueOf()) && <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>}
    {blog.readTime && <span>{blog.readTime}</span>}
  </div>;
}

export default function BlogCard({ blog }) {
  const path = `/blogs/${encodeURIComponent(blog.slug)}`;
  return <article className="destination-card journal-card">
    <div className="destination-card__image-wrap"><ContentImage src={blog.img} alt={blog.img ? `Cover image for ${blog.title}` : ''} /></div>
    <div className="destination-card__body">
      {blog.category && <div className="card-kicker">{blog.category}</div>}
      <h3><Link to={path}>{blog.title}</Link></h3>
      {blog.excerpt && <p>{blog.excerpt}</p>}
      <BlogMeta blog={blog} />
    </div>
  </article>;
}
