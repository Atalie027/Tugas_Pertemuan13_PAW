"use client";
import { useEffect, useRef, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Ringkas() {
  const [teks, setTeks] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [detik, setDetik] = useState(0);
  const [hasil, setHasil] = useState(null); // { poin: [...], kategori }
  const [galat, setGalat] = useState("");
  const kontrol = useRef(null);

  useEffect(() => {
    if (!memuat) return;
    setDetik(0);
    const id = setInterval(() => setDetik((d) => d + 1), 1000);
    return () => clearInterval(id);
  }, [memuat]);

  async function ringkas(e) {
    e.preventDefault();
    setGalat("");
    setHasil(null);
    setMemuat(true);
    kontrol.current = new AbortController();

    try {
      const res = await fetch(`${API}/ringkas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
        signal: kontrol.current.signal,
      });
      if (res.status === 502) {
        setGalat("Layanan AI sedang bermasalah atau keluarannya tidak valid. Coba lagi nanti.");
        return;
      }
      if (res.status === 422) {
        setGalat("Teks tidak valid: minimal 50 karakter dan maksimal 4700 karakter.");
        return;
      }
      if (!res.ok) {
        setGalat(`Terjadi kesalahan (status ${res.status}).`);
        return;
      }
      setHasil(await res.json());
    } catch (err) {
      if (err.name === "AbortError") {
        setGalat("Permintaan dibatalkan.");
      } else {
        setGalat("Tidak dapat terhubung ke server.");
      }
    } finally {
      setMemuat(false);
    }
  }

  function batal() {
    kontrol.current?.abort();
  }

  function ubahPoin(i, nilai) {
    setHasil({ ...hasil, poin: hasil.poin.map((p, j) => (j === i ? nilai : p)) });
  }

  return (
    <main style={{ padding: 24, maxWidth: 640 }}>
      <h1>Ringkas pengumuman</h1>

      <form onSubmit={ringkas}>
        <label htmlFor="teks">Teks pengumuman</label>
        <textarea
          id="teks"
          rows={8}
          style={{ display: "block", width: "100%", margin: "8px 0" }}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Tempel pengumuman (minimal 50 karakter)"
        />
        <button type="submit" disabled={memuat}>
          {memuat ? "Memproses..." : "Ringkas"}
        </button>{" "}
        {memuat && (
          <button type="button" onClick={batal}>
            Batalkan
          </button>
        )}
      </form>

      {memuat && (
        <p role="status">
          Model sedang meringkas... {detik} detik (perkiraan 5 sampai 15 detik)
        </p>
      )}

      {galat && (
        <p role="alert" style={{ color: "red" }}>
          {galat}
        </p>
      )}

      {hasil && (
        <section style={{ marginTop: 16 }}>
          <p>
            <strong style={{ background: "#eef", padding: "2px 6px" }}>Dibuat AI</strong>{" "}
            Periksa dan edit sebelum dipakai. Hasil dapat keliru.
          </p>
          <p>Kategori: {hasil.kategori}</p>
          {hasil.poin.map((p, i) => (
            <textarea
              key={i}
              rows={2}
              style={{ display: "block", width: "100%", margin: "6px 0" }}
              value={p}
              onChange={(e) => ubahPoin(i, e.target.value)}
              aria-label={`Poin ${i + 1}`}
            />
          ))}
        </section>
      )}
    </main>
  );
}