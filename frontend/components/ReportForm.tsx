import { useEffect, useState } from "react";

type ReportFormProps = {
  onSubmit: (data: any) => void;
  defaultLat?: number | null;
  defaultLng?: number | null;
};

export default function ReportForm({
  onSubmit,
  defaultLat,
  defaultLng,
}: ReportFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("Low");
  const [lat, setLat] = useState<number | "">("");
  const [lng, setLng] = useState<number | "">("");

  // 🔄 Auto-update when user clicks map
  useEffect(() => {
    if (defaultLat && defaultLng) {
      setLat(Number(defaultLat.toFixed(6)));
      setLng(Number(defaultLng.toFixed(6)));
    }
  }, [defaultLat, defaultLng]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lat || !lng) {
      alert("Please select a location on the map or enter coordinates.");
      return;
    }
    onSubmit({ title, description, severity, lat, lng });
    setTitle("");
    setDescription("");
    setSeverity("Low");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-4 rounded shadow space-y-3"
    >
      <div>
        <label className="block text-sm font-semibold">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="border p-2 w-full rounded"
          placeholder="Incident title"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border p-2 w-full rounded"
          placeholder="Describe what happened..."
        />
      </div>

      <div>
        <label className="block text-sm font-semibold">Severity</label>
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="border p-2 w-full rounded"
        >
          <option>Low</option>
          <option>Moderate</option>
          <option>High</option>
          <option>Critical</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-sm font-semibold">Latitude</label>
          <input
            type="number"
            step="any"
            value={lat}
            onChange={(e) => setLat(Number(e.target.value))}
            className="border p-2 w-full rounded"
            placeholder="Latitude"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold">Longitude</label>
          <input
            type="number"
            step="any"
            value={lng}
            onChange={(e) => setLng(Number(e.target.value))}
            className="border p-2 w-full rounded"
            placeholder="Longitude"
          />
        </div>
      </div>

      <button
        type="submit"
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        Report
      </button>
    </form>
  );
}
