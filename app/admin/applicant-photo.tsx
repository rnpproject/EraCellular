import { useEffect, useRef, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { type Row } from "../../lib/data";
import { post } from "../ui";
async function loadPhoto(id: string) {
  const form = new FormData();
  form.set("id", id);
  form.set("kind", "photo");
  const result = await post("file", form);
  if (result.url) {
    const response = await fetch(result.url, {
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw Error("Foto tidak tersedia");
    return response.blob();
  }
  const bytes = Uint8Array.from(atob(result.bytes), (c) => c.charCodeAt(0));
  return new Blob([bytes], {
    type: result.name.endsWith(".png") ? "image/png" : "image/jpeg",
  });
}

export function ApplicantPhoto({ candidate }: { candidate: Row }) {
  const root = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState("");
  const [retry, again] = useState(0);
  useEffect(() => {
    const entry = root.current!.closest("details")!;
    const sync = () => {
      if (!entry.open) setSrc("");
      setOpen(entry.open);
    };
    sync();
    entry.addEventListener("toggle", sync);
    return () => entry.removeEventListener("toggle", sync);
  }, []);
  useEffect(() => {
    if (!open) return;
    let active = true,
      url = "";
    setSrc("");
    loadPhoto(candidate.id)
      .then((photo) => {
        if (active) {
          url = URL.createObjectURL(photo);
          setSrc(url);
        }
      })
      .catch(() => {
        if (active) setSrc("failed");
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, retry, candidate.id]);
  return (
    <div className="candidatePhoto" ref={root}>
      {open &&
        (!src ? (
          <span role="status">Memuat foto…</span>
        ) : src === "failed" ? (
          <button type="button" onClick={() => again((n) => n + 1)}>
            Muat ulang foto
          </button>
        ) : (
          <>
            <button
              type="button"
              aria-label={"Perbesar foto " + candidate.name}
              onClick={() => modal.current?.showModal()}
            >
              <img
                alt={"Foto " + candidate.name}
                src={src}
                onError={() => setSrc("failed")}
              />
              <Maximize2 size={16} aria-hidden />
            </button>
            <dialog
              className="photoDialog"
              ref={modal}
              aria-label={"Foto " + candidate.name}
            >
              <div className="editorHeader">
                <strong>{candidate.name}</strong>
                <button
                  aria-label="Tutup foto"
                  onClick={() => modal.current?.close()}
                >
                  <X size={18} />
                </button>
              </div>
              <img src={src} alt={"Foto " + candidate.name} />
            </dialog>
          </>
        ))}
    </div>
  );
}
