"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import type { EventStatus } from "@/lib/queries";
import {
  AdminButton,
  AdminIcon,
  ContentImage,
  EmptyState,
  EVENT_STATUSES,
  EventStatusBadge,
  PageHeading,
  QueryFeedback,
  RowActions,
  SectionHeading,
} from "../admin-ui";
import { useAdminFeedback } from "../admin-feedback";
import { HeroPreview } from "../content-preview";
import EventDetailModal from "../modals/event-detail-modal";
import HeroEventModal from "../modals/hero-event-modal";

type Modal =
  | { type: "event"; id?: string }
  | { type: "hero"; context: "dashboard" | "offline" }
  | null;

function eventDate(date: string, timezone: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  }).format(new Date(date));
}

export default function EventsManager() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const query = useQuery(trpc.list.events.queryOptions());
  const [modal, setModal] = useState<Modal>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<EventStatus | "all">("all");
  const { notify, feedback } = useAdminFeedback();
  const events = query.data || [];
  const visible = events.filter(
    (event) =>
      (status === "all" || event.status === status) &&
      `${event.title} ${event.location || ""}`
        .toLocaleLowerCase("id")
        .includes(search.toLocaleLowerCase("id")),
  );

  function invalidate() {
    void queryClient.invalidateQueries({
      queryKey: trpc.list.events.queryKey(),
    });
    for (const pageContext of ["dashboard", "offline"])
      void queryClient.invalidateQueries({
        queryKey: trpc.read.hero.queryKey({ pageContext }),
      });
  }
  const remove = useMutation(
    trpc.delete.event.mutationOptions({
      onSuccess: () => {
        invalidate();
        notify("Event berhasil dihapus.");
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
        title="Event & Hero"
        description="Kelola jadwal event serta tampilan hero di beranda dan halaman Offline."
        action={
          <AdminButton
            variant="primary"
            onClick={() => setModal({ type: "event" })}
          >
            <AdminIcon name="plus" />
            Tambah event
          </AdminButton>
        }
      />
      <section className="mb-9" aria-label="Hero event">
        <SectionHeading title="Hero event" />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <HeroPreview
            context="dashboard"
            title="Hero beranda"
            path="/"
            events={events}
            onEdit={() => setModal({ type: "hero", context: "dashboard" })}
          />
          <HeroPreview
            context="offline"
            title="Hero halaman Offline"
            path="/offline"
            events={events}
            onEdit={() => setModal({ type: "hero", context: "offline" })}
          />
        </div>
      </section>
      <section aria-label="Daftar event">
        <SectionHeading title="Daftar event" count={query.data?.length} />
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="cms-search">
            <AdminIcon name="search" />
            <input
              aria-label="Cari event"
              className="cms-input"
              placeholder="Cari judul atau lokasi event…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter status event"
            className="cms-input sm:!w-48"
            value={status}
            onChange={(e) => setStatus(e.target.value as EventStatus | "all")}
          >
            <option value="all">Semua status</option>
            {Object.entries(EVENT_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {query.isPending || query.isError ? (
          <QueryFeedback
            pending={query.isPending}
            error={query.error}
            onRetry={() => query.refetch()}
          />
        ) : visible.length ? (
          <div className="cms-card overflow-hidden">
            <div className="cms-eyebrow hidden grid-cols-[minmax(0,1fr)_130px_110px_142px] gap-5 border-b border-white/10 px-5 py-4 xl:grid">
              <span>Event</span>
              <span>Jadwal</span>
              <span>Status</span>
              <span className="text-right">Tindakan</span>
            </div>
            <div className="divide-y divide-white/10">
              {visible.map((event) => (
                <article
                  key={event.id}
                  className="grid min-w-0 grid-cols-1 items-center gap-4 p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_130px_110px_142px] xl:gap-5"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <ContentImage
                      src={event.poster_url}
                      className="h-16 w-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold leading-relaxed">
                        {event.title}
                      </h3>
                      <p className="cms-muted mt-1 text-xs leading-relaxed">
                        {event.location || "Lokasi belum diatur"}{" "}
                        <span aria-hidden="true">·</span> {event.type}
                      </p>
                      {event.is_featured && (
                        <span className="cms-badge mt-2">Event utama</span>
                      )}
                    </div>
                  </div>
                  <p className="cms-muted text-sm">
                    <span className="mr-2 text-xs xl:hidden">Jadwal</span>
                    {eventDate(event.start_at, event.timezone)}
                  </p>
                  <div>
                    <EventStatusBadge status={event.status} />
                  </div>
                  <div className="flex justify-end">
                    <RowActions
                      name={event.title}
                      onEdit={() => setModal({ type: "event", id: event.id })}
                      onDelete={() => {
                        if (confirm(`Hapus event “${event.title}”?`))
                          remove.mutate({ id: event.id });
                      }}
                      deleting={
                        remove.isPending &&
                        Boolean(
                          remove.variables && remove.variables.id === event.id,
                        )
                      }
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            title={events.length ? "Event tidak ditemukan" : "Belum ada event"}
            description={
              events.length
                ? "Coba kata kunci atau status yang lain."
                : "Tambahkan event pertama untuk ditampilkan di website."
            }
          />
        )}
        {!query.isPending && !query.isError && (
          <p className="cms-muted mt-4 text-xs">
            Menampilkan {visible.length} dari {events.length} event
          </p>
        )}
      </section>
      {modal?.type === "event" && (
        <EventDetailModal
          itemId={modal.id}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal?.type === "hero" && (
        <HeroEventModal
          pageContext={modal.context}
          title={
            modal.context === "dashboard"
              ? "Edit hero beranda"
              : "Edit hero halaman Offline"
          }
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {feedback}
    </>
  );
}
