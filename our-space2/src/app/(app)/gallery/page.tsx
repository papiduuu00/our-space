"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Images,
  ChevronDown,
  Pencil,
  Trash2,
  ImagePlus,
  Check,
  Loader2,
  X,
} from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { Lightbox } from "@/components/Lightbox";
import {
  SectionHeader,
  EmptyState,
  PageLoader,
  PersonBadge,
} from "@/components/ui";
import { GALLERY_BUCKET } from "@/lib/constants";
import { bucketUrl, fileExt } from "@/lib/storage";
import { fmtDate } from "@/lib/format";
import type { GalleryAlbum, GalleryPhoto } from "@/lib/types";

export default function GalleryPage() {
  const albums = useTable<GalleryAlbum>("gallery_albums", (a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  const photos = useTable<GalleryPhoto>("gallery_photos", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  const { me, profileById } = useSession();
  const toast = useToast();

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [modalAlbum, setModalAlbum] = useState<GalleryAlbum | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ urls: string[]; index: number } | null>(
    null
  );

  const photosByAlbum = useMemo(() => {
    const map = new Map<string, GalleryPhoto[]>();
    for (const p of photos.rows) {
      const list = map.get(p.album_id) ?? [];
      list.push(p);
      map.set(p.album_id, list);
    }
    return map;
  }, [photos.rows]);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function openNew() {
    setModalAlbum(null);
    setModalOpen(true);
  }
  function openEdit(a: GalleryAlbum) {
    setModalAlbum(a);
    setModalOpen(true);
  }

  async function saveAlbum(title: string, description: string | null) {
    if (modalAlbum) {
      albums.upsertLocal({ ...modalAlbum, title, description });
      await albums
        .supabase.from("gallery_albums")
        .update({ title, description })
        .eq("id", modalAlbum.id);
      toast("Album updated");
    } else {
      const optimistic: GalleryAlbum = {
        id: crypto.randomUUID(),
        title,
        description,
        created_by: me?.id ?? null,
        created_at: new Date().toISOString(),
      };
      albums.upsertLocal(optimistic);
      setExpanded((prev) => new Set(prev).add(optimistic.id)); // open new album
      const { error } = await albums.supabase.from("gallery_albums").insert({
        id: optimistic.id,
        title,
        description,
        created_by: me?.id ?? null,
      });
      if (error) {
        albums.removeLocal(optimistic.id);
        toast("Couldn't create album", "error");
        return;
      }
      toast("Album created");
    }
    setModalOpen(false);
  }

  async function addPhotos(album: GalleryAlbum, files: FileList | null) {
    if (!files) return;
    const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imgs.length === 0) return;
    setUploadingId(album.id);
    for (const file of imgs) {
      const path = `${album.id}/${crypto.randomUUID()}.${fileExt(file.name)}`;
      const { error } = await photos.supabase.storage
        .from(GALLERY_BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type });
      if (!error) {
        await photos.supabase
          .from("gallery_photos")
          .insert({ album_id: album.id, path });
      }
    }
    setUploadingId(null);
    photos.reload();
    toast(`Added ${imgs.length} photo${imgs.length === 1 ? "" : "s"}`);
  }

  async function deletePhoto(p: GalleryPhoto) {
    photos.removeLocal(p.id);
    await photos.supabase.storage.from(GALLERY_BUCKET).remove([p.path]);
    await photos.supabase.from("gallery_photos").delete().eq("id", p.id);
  }

  async function deleteAlbum(album: GalleryAlbum) {
    if (
      !window.confirm(
        `Delete “${album.title}” and all its photos? This can't be undone.`
      )
    )
      return;
    const pics = photosByAlbum.get(album.id) ?? [];
    albums.removeLocal(album.id);
    if (pics.length)
      await photos.supabase.storage
        .from(GALLERY_BUCKET)
        .remove(pics.map((p) => p.path));
    await albums.supabase.from("gallery_albums").delete().eq("id", album.id);
    toast("Album deleted");
  }

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Gallery"
        subtitle="Our shared photos, gathered into albums."
        action={
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={18} /> New album
          </button>
        }
      />

      {albums.loading ? (
        <PageLoader />
      ) : albums.rows.length === 0 ? (
        <EmptyState
          icon={<Images size={26} />}
          title="No albums yet"
          hint="Create an album with a title, then fill it with photos."
          action={
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={18} /> Create your first album
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {albums.rows.map((album) => {
            const pics = photosByAlbum.get(album.id) ?? [];
            const isOpen = expanded.has(album.id);
            const urls = pics.map((p) => bucketUrl(GALLERY_BUCKET, p.path));
            return (
              <div key={album.id} className="card overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-2 p-4">
                  <button
                    onClick={() => toggle(album.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    aria-expanded={isOpen}
                  >
                    <ChevronDown
                      size={20}
                      className="shrink-0 text-faint transition-transform duration-200"
                      style={{ transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)" }}
                    />
                    <div className="min-w-0">
                      <h2 className="section-title truncate text-lg text-ink">
                        {album.title}
                      </h2>
                      <p className="text-xs text-faint">
                        {pics.length} photo{pics.length === 1 ? "" : "s"} ·{" "}
                        {fmtDate(album.created_at, true)}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => openEdit(album)}
                    aria-label="Edit album"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={17} />
                  </button>
                </div>

                {/* Expanded body */}
                {isOpen && (
                  <div className="animate-fade-in border-t px-4 pt-4 pb-4">
                    {album.description && (
                      <p className="mb-3 text-[0.95rem] leading-relaxed whitespace-pre-wrap text-muted">
                        {album.description}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {pics.map((p, i) => (
                        <div
                          key={p.id}
                          className="group relative aspect-square overflow-hidden rounded-xl border"
                        >
                          <button
                            onClick={() => setLightbox({ urls, index: i })}
                            className="h-full w-full"
                            aria-label="View photo"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={urls[i]}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                          </button>
                          <button
                            onClick={() => deletePhoto(p)}
                            aria-label="Delete photo"
                            className="absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}

                      {/* Add photos tile */}
                      <label
                        className="grid aspect-square cursor-pointer place-items-center rounded-xl border border-dashed text-faint transition-colors hover:bg-surface-2"
                        style={{ borderColor: "var(--color-line-strong)" }}
                      >
                        {uploadingId === album.id ? (
                          <Loader2 size={22} className="animate-spin" />
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <ImagePlus size={22} />
                            <span className="text-[11px] font-medium">Add</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          hidden
                          onChange={(e) => {
                            addPhotos(album, e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-3">
                      <PersonBadge profile={profileById(album.created_by)} />
                      <button
                        onClick={() => deleteAlbum(album)}
                        className="btn btn-ghost text-sm text-danger"
                      >
                        <Trash2 size={15} /> Delete album
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AlbumModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        album={modalAlbum}
        onSubmit={saveAlbum}
      />

      <Lightbox
        urls={lightbox?.urls ?? null}
        startIndex={lightbox?.index ?? 0}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}

function AlbumModal({
  open,
  onClose,
  album,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  album: GalleryAlbum | null;
  onSubmit: (title: string, description: string | null) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(album?.title ?? "");
      setDescription(album?.description ?? "");
    }
  }, [open, album]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={album ? "Edit album" : "New album"}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!title.trim()}
            onClick={() => onSubmit(title.trim(), description.trim() || null)}
          >
            <Check size={17} /> Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="a-title">
            Album title
          </label>
          <input
            id="a-title"
            className="field"
            placeholder="Weekend in the mountains…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="a-desc">
            Description{" "}
            <span className="font-normal text-faint">(optional)</span>
          </label>
          <textarea
            id="a-desc"
            className="field"
            placeholder="A few words about this one…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
