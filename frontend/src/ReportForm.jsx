import { useState } from "react";
import { api, useApi, nice } from "./api";

export default function ReportForm({ onDone, onView }) {
  const zones = useApi("/hotspots/zones");
  const [place, setPlace] = useState({ beach_name: "", lat: "", lng: "" });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  function pickZone(e) {
    const z = zones.data?.find((z) => z.name === e.target.value);
    setPlace(
      z
        ? { beach_name: z.name, lat: z.lat, lng: z.lng }
        : { beach_name: "", lat: "", lng: "" },
    );
  }
  function locate() {
    setError("");
    if (!navigator.geolocation)
      return setError("Location is not available. Choose a beach instead.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setPlace({
          beach_name: "",
          lat: coords.latitude.toFixed(6),
          lng: coords.longitude.toFixed(6),
        }),
      () => setError("Could not get your location. Choose a beach instead."),
    );
  }
  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(
        await api("/reports", { method: "POST", body: new FormData(form) }),
      );
      form.reset();
      setPreview("");
      setPlace({ beach_name: "", lat: "", lng: "" });
      onDone();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="split">
      <form onSubmit={submit}>
        <h1>Report waste on a beach</h1>
        <label>
          Photo (up to 10 MB)
          <input
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(e) =>
              setPreview(
                e.target.files[0] ? URL.createObjectURL(e.target.files[0]) : "",
              )
            }
          />
        </label>
        {preview && <img src={preview} alt="Selected photo" />}
        <button type="button" className="secondary" onClick={locate}>
          Use my location
        </button>
        <label>
          Or choose a beach
          <select value={place.beach_name} onChange={pickZone}>
            <option value="">Select a beach</option>
            {zones.data?.map((z) => (
              <option key={z.id}>{z.name}</option>
            ))}
          </select>
        </label>
        <input type="hidden" name="beach_name" value={place.beach_name} />
        {["lat", "lng"].map((k) => (
          <label key={k}>
            {k === "lat" ? "Latitude" : "Longitude"}
            <input
              name={k}
              type="number"
              step="any"
              required
              value={place[k]}
              onChange={(e) => setPlace({ ...place, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          What did you see?
          <textarea name="description" rows="3" />
        </label>
        <label>
          Your name (optional)
          <input name="reporter_name" />
        </label>
        <button disabled={busy}>
          {busy ? "Analyzing photo…" : "Send report"}
        </button>
        {error && <p className="error">{error}</p>}
      </form>

      <aside>
        {!result ? (
          <p>The detection result appears here after you send a report.</p>
        ) : (
          <>
            <h2>Report sent</h2>
            <img
              src={result.annotated_image_url || result.image_url}
              alt="Analyzed beach"
            />
            {result.analysis_status === "failed" ? (
              <p className="error">
                The report was saved, but the photo could not be analyzed.
              </p>
            ) : (
              <>
                <p>
                  {result.severity_level} severity ({result.severity_score} of
                  100){result.analysis_status === "mock" && ", demo analysis"}
                </p>
                <ul>
                  {result.waste_types.map((w, i) => (
                    <li key={i}>
                      {w.count} × {nice(w.label)}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {result.hotspot_id && (
              <button onClick={() => onView(result.hotspot_id)}>
                View on map
              </button>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
