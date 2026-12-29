import { useEffect, useState } from "react";
import { api } from "./api";

export default function CleanupHistory({ hotspots = [], version }) {
  const [items, setItems] = useState([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    async function load() {
      setBusy(true);
      setError("");
      try {
        const details = await Promise.all(
          (hotspots || []).map((h) =>
            api(`/hotspots/${encodeURIComponent(h.id)}`),
          ),
        );
        const rows = details
          .flatMap((d) => d.cleanups || [])
          .sort((a, b) => new Date(b.cleaned_at) - new Date(a.cleaned_at));
        if (live) setItems(rows);
      } catch (e) {
        if (live) setError(e.message);
      } finally {
        if (live) setBusy(false);
      }
    }
    if (hotspots?.length) load();
    else {
      setItems([]);
      setBusy(false);
    }
    return () => {
      live = false;
    };
  }, [hotspots, version]);
  return (
    <div className="content-stack">
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h2>Completed cleanup interventions</h2>
            <p>Before-and-after evidence recorded by volunteers.</p>
          </div>
          <span className="small-count">{items.length} records</span>
        </div>
        {busy ? (
          <p className="muted">Loading cleanup records…</p>
        ) : error ? (
          <p className="error">{error}</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <span>↺</span>
            <h3>No cleanup history yet</h3>
            <p>
              Once a report is marked as cleaned, its before-and-after record
              will appear here.
            </p>
          </div>
        ) : (
          <div className="history-grid">
            {items.map((c) => (
              <article className="history-card" key={c.id}>
                <div className="history-card-top">
                  <b>{c.volunteer_name || "Volunteer team"}</b>
                  <span>
                    {c.cleaned_at
                      ? new Date(c.cleaned_at).toLocaleDateString()
                      : ""}
                  </span>
                </div>
                <div className="compare large-compare">
                  <figure>
                    <img
                      src={c.before_annotated_url || c.before_image_url}
                      alt="Before cleanup"
                    />
                    <figcaption>
                      Before · severity {c.before_severity}
                    </figcaption>
                  </figure>
                  <figure>
                    <img
                      src={c.after_annotated_url || c.after_image_url}
                      alt="After cleanup"
                    />
                    <figcaption>After · severity {c.after_severity}</figcaption>
                  </figure>
                </div>
                <div className="history-impact">
                  <div>
                    <b>{c.improvement_pct}%</b>
                    <small>Severity improvement</small>
                  </div>
                  <div>
                    <b>
                      {c.before_items ?? "—"} → {c.after_items ?? "—"}
                    </b>
                    <small>Detected items</small>
                  </div>
                </div>
                {c.notes && <p className="muted">{c.notes}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
