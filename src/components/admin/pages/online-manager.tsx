"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import {
  AdminButton,
  AdminIcon,
  ContentImage,
  EmptyState,
  PageHeading,
  QueryFeedback,
  RowActions,
  SectionHeading,
} from "../admin-ui";
import { useAdminFeedback } from "../admin-feedback";
import { BannerPreview, HeroPreview } from "../content-preview";
import HeroEventModal from "../modals/hero-event-modal";
import PlaylistModal from "../modals/playlist-modal";
import PromotionalBannerModal from "../modals/promotional-banner-modal";

type Modal =
  { type: "hero" | "banner" } | { type: "playlist"; id?: string } | null;

export default function OnlineManager() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const query = useQuery(trpc.list.playlists.queryOptions());
  const [modal, setModal] = useState<Modal>(null);
  const [search, setSearch] = useState("");
  const { notify, feedback } = useAdminFeedback();
  const playlists = query.data || [];
  const visible = playlists.filter((item) =>
    `${item.nama_playlist || ""} ${item.category || ""}`
      .toLocaleLowerCase("id")
      .includes(search.toLocaleLowerCase("id")),
  );
  function invalidate() {
    void queryClient.invalidateQueries({
      queryKey: trpc.list.playlists.queryKey(),
    });
    void queryClient.invalidateQueries({
      queryKey: trpc.read.hero.queryKey({ pageContext: "online" }),
    });
    void queryClient.invalidateQueries({
      queryKey: trpc.read.bannerAdmin.queryKey(),
    });
  }
  const remove = useMutation(
    trpc.delete.playlist.mutationOptions({
      onSuccess: () => {
        invalidate();
        notify("Playlist berhasil dihapus.");
      },
      onError: (error) => notify(error.message, true),
    }),
  );
  function saved() {
    invalidate();
    notify("Perubahan berhasil disimpan.");
  }
  return (
    <>
      <PageHeading
        title="Online Page"
        description="Atur hero, playlist YouTube, dan banner Spotify untuk halaman Online."
        action={
          <AdminButton
            variant="primary"
            onClick={() => setModal({ type: "playlist" })}
          >
            <AdminIcon name="plus" />
            Tambah playlist
          </AdminButton>
        }
      />
      <section className="mb-9" aria-label="Tampilan halaman Online">
        <SectionHeading title="Tampilan halaman" />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <HeroPreview
            context="online"
            title="Hero halaman Online"
            path="/online"
            onEdit={() => setModal({ type: "hero" })}
          />
          <BannerPreview onEdit={() => setModal({ type: "banner" })} />
        </div>
      </section>
      <section aria-label="Playlist YouTube">
        <SectionHeading title="Playlist YouTube" count={query.data?.length} />
        <div className="cms-search mb-4">
          <AdminIcon name="search" />
          <input
            aria-label="Cari playlist"
            className="cms-input"
            placeholder="Cari nama atau kategori playlist…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {query.isPending || query.isError ? (
          <QueryFeedback
            pending={query.isPending}
            error={query.error}
            onRetry={() => query.refetch()}
          />
        ) : visible.length ? (
          <div className="cms-card divide-y divide-white/10 overflow-hidden">
            {visible.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:p-5"
              >
                <ContentImage
                  src={item.thumbnail_url}
                  className="aspect-video w-24 shrink-0 rounded-lg sm:w-32"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold leading-relaxed">
                    {item.nama_playlist || "Playlist tanpa nama"}
                  </h3>
                  <p className="cms-muted mt-2 text-xs leading-relaxed">
                    {item.category || "Tanpa kategori"}
                    {item.duration ? ` · ${item.duration}` : ""}
                  </p>
                  {item.is_active === false && (
                    <span className="cms-badge mt-2">Nonaktif</span>
                  )}
                </div>
                <div className="flex w-full justify-end sm:w-auto">
                  <RowActions
                    name={item.nama_playlist || "playlist"}
                    onEdit={() => setModal({ type: "playlist", id: item.id })}
                    onDelete={() => {
                      if (
                        confirm(
                          `Hapus playlist “${item.nama_playlist || "ini"}”?`,
                        )
                      )
                        remove.mutate({ id: item.id });
                    }}
                    deleting={
                      remove.isPending &&
                      Boolean(
                        remove.variables && remove.variables.id === item.id,
                      )
                    }
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={
              playlists.length
                ? "Playlist tidak ditemukan"
                : "Belum ada playlist"
            }
            description={
              playlists.length
                ? "Coba kata kunci yang lain."
                : "Tambahkan playlist YouTube untuk halaman Online."
            }
          />
        )}
        {!query.isPending && !query.isError && (
          <p className="cms-muted mt-4 text-xs">
            Menampilkan {visible.length} dari {playlists.length} playlist
          </p>
        )}
      </section>
      {modal?.type === "hero" && (
        <HeroEventModal
          pageContext="online"
          title="Edit hero halaman Online"
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal?.type === "banner" && (
        <PromotionalBannerModal
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal?.type === "playlist" && (
        <PlaylistModal
          itemId={modal.id}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {feedback}
    </>
  );
}
