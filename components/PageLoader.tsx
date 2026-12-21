/** The admin's page loader: the same content-shaped skeleton as the site, but plain. */
export default function PageLoader() {
  return (
    <div className="page-skel page-skel--plain" role="status" aria-label="Loading">
      <div className="page-skel__copy" style={{ padding: 32 }}>
        <span className="skel skel--title skel--short" />
        <span className="skel skel--line" />
        <span className="skel skel--line" />
        <span className="skel skel--line skel--short" />
        <span className="skel skel--media" style={{ marginTop: 12 }} />
      </div>
    </div>
  );
}
