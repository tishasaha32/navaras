/**
 * Shown while a page is being prepared: grey shapes where the heading, text, picture and cards
 * will be, so the page feels already there. It fades in only if the wait is noticeable.
 */
export default function PageSkeleton() {
  return (
    <div className="page-skel" role="status" aria-label="Loading">
      <section className="page-skel__hero">
        <div className="container page-skel__split">
          <div className="page-skel__copy">
            <span className="skel skel--pill" />
            <span className="skel skel--title" />
            <span className="skel skel--title skel--short" />
            <span className="skel skel--line" />
            <span className="skel skel--line" />
            <span className="skel skel--line skel--short" />
            <span className="page-skel__buttons">
              <span className="skel skel--button" />
              <span className="skel skel--button" />
            </span>
          </div>
          <span className="skel skel--arch" />
        </div>
      </section>
      <section className="container page-skel__cards">
        {[0, 1, 2].map((i) => (
          <span key={i} className="page-skel__card">
            <span className="skel skel--media" />
            <span className="skel skel--line skel--title-sm" />
            <span className="skel skel--line" />
            <span className="skel skel--line skel--short" />
          </span>
        ))}
      </section>
    </div>
  );
}
