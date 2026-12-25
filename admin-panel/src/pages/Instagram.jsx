import { Badge, Empty, Page } from '../components/ui.jsx';
import { useData } from '../data.jsx';
import { formatDate } from '../format.js';

const LABELS = { claimed: 'Running', publishing: 'Publishing', published: 'Published', failed: 'Failed', needs_review: 'Check Instagram', dry_run: 'Test run, not posted' };

export default function Instagram() {
  const { posts, loaded, errors } = useData();
  return (
    <Page title="Instagram automation" source={{ loaded: loaded.posts, error: errors.posts }}>
      {posts.length ? (
        <div className="cards">
          {posts.map((post) => (
            <article className="card" key={post.id}>
              <header><h3>{post.productName}</h3><Badge status={post.status} label={LABELS[post.status]} /></header>
              {post.imageUrl ? <img src={post.imageUrl} alt={`Generated for ${post.productName}`} className="post" loading="lazy" /> : null}
              {post.caption ? <p className="caption">{post.caption}</p> : null}
              {post.error ? <p className="alert">{post.error}</p> : null}
              <p className="muted">{formatDate(post.claimedAt)}{post.mediaId ? ` | Media ID ${post.mediaId}` : ''}</p>
              {post.permalink?.startsWith('https://') ? <a href={post.permalink} target="_blank" rel="noreferrer">Open Instagram post</a> : null}
            </article>
          ))}
        </div>
      ) : <Empty>No runs yet. The daily n8n workflow reports here.</Empty>}
    </Page>
  );
}
