import { BLOG_URL, EMAIL, GITHUB, LINKEDIN, NAV } from "~/content/home";

export type HomePost = { id: string; title: string; handle: string };

export function HomeFooter({ posts }: { posts: readonly HomePost[] }) {
  return (
    <footer className="jj-footer">
      <div className="jj-footer__columns">
        <nav aria-labelledby="jj-footer-blog">
          <h2 id="jj-footer-blog">From the blog</h2>
          <ul role="list">
            {posts.map((post) => (
              <li key={post.id}>
                <a href={`${BLOG_URL}/${post.handle}`}>{post.title}</a>
              </li>
            ))}
            <li>
              <a href={BLOG_URL}>All posts</a>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="jj-footer-site">
          <h2 id="jj-footer-site">Site</h2>
          <ul role="list">
            {NAV.filter((link) => !link.external).map((link) => (
              <li key={link.label}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="jj-footer-contact">
          <h2 id="jj-footer-contact">Contact</h2>
          <ul role="list">
            <li>
              <a href={`mailto:${EMAIL}`}>Email</a>
            </li>
            <li>
              <a href={LINKEDIN}>LinkedIn</a>
            </li>
            <li>
              <a href={GITHUB}>GitHub</a>
            </li>
          </ul>
        </nav>
      </div>
      <p className="jj-footer__base">
        <span>John Jeffrey Jamen</span>
        <span>Shopify App &amp; Theme Developer</span>
        <span>Built with Hydrogen</span>
      </p>
    </footer>
  );
}
