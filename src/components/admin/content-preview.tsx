"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTRPC } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/routers/_app";
import {
  AdminButton,
  AdminIcon,
  ContentImage,
  QueryFeedback,
} from "./admin-ui";

type EventRow = RouterOutputs["list"]["events"][number];

export function HeroPreview({
  context,
  title,
  path,
  onEdit,
  events = [],
}: {
  context: "dashboard" | "offline" | "online";
  title: string;
  path: string;
  onEdit: () => void;
  events?: EventRow[];
}) {
  const trpc = useTRPC();
  const query = useQuery(trpc.read.hero.queryOptions({ pageContext: context }));
  const hero = query.data;
  const linked = events.find((event) => event.id === hero?.event_id);
  const image =
    hero?.background_photo_url ||
    hero?.png_image_url ||
    linked?.poster_url ||
    (context === "dashboard" ? "/images/hero3.png" : null);
  return (
    <article className="cms-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <Link
            href={path}
            target="_blank"
            rel="noopener noreferrer"
            className="cms-muted mt-1 inline-flex min-h-8 items-center gap-1.5 text-xs hover:text-white"
          >
            {path}
            <AdminIcon name="external" className="!h-3 !w-3" />
          </Link>
        </div>
        <AdminButton
          onClick={onEdit}
          disabled={query.isPending || query.isError}
          aria-label={`Edit ${title}`}
        >
          <AdminIcon name="edit" />
          Edit
        </AdminButton>
      </div>
      {query.isPending || query.isError ? (
        <div className="p-4">
          <QueryFeedback
            pending={query.isPending}
            error={query.error}
            onRetry={() => query.refetch()}
          />
        </div>
      ) : (
        <div className="flex items-center gap-4 p-5">
          <ContentImage src={image} className="h-24 w-28 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-medium leading-relaxed">
              {hero?.teks_judul ||
                linked?.title ||
                (hero ? "Tampilan hero" : "Hero belum diatur")}
            </p>
            <p className="cms-muted mt-2 line-clamp-2 text-xs leading-relaxed">
              {linked
                ? `Terhubung ke ${linked.title}`
                : hero?.teks_detail ||
                  "Atur gambar, teks, dan tombol pada halaman ini."}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}

export function BannerPreview({ onEdit }: { onEdit: () => void }) {
  const trpc = useTRPC();
  const query = useQuery(trpc.read.bannerAdmin.queryOptions());
  const banner = query.data;
  return (
    <article className="cms-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold">Banner Spotify</h3>
          <p className="cms-muted mt-2 text-xs">Promosi di halaman Online</p>
        </div>
        <AdminButton
          onClick={onEdit}
          disabled={query.isPending || query.isError}
          aria-label="Edit banner Spotify"
        >
          <AdminIcon name="edit" />
          Edit
        </AdminButton>
      </div>
      {query.isPending || query.isError ? (
        <div className="p-4">
          <QueryFeedback
            pending={query.isPending}
            error={query.error}
            onRetry={() => query.refetch()}
          />
        </div>
      ) : (
        <div className="flex items-center gap-4 p-5">
          <ContentImage
            src={banner?.foto_url}
            className="h-24 w-24 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-medium leading-relaxed">
              {banner?.headline || "Escape di Spotify"}
            </p>
            <p className="cms-muted mt-2 line-clamp-2 text-xs leading-relaxed">
              {banner?.deskripsi ||
                "Atur gambar, ajakan mendengarkan, dan tautan Spotify."}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}
