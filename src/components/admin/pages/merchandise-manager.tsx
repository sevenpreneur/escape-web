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
import MerchandiseModal from "../modals/merchandise-modal";

export default function MerchandiseManager() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const query = useQuery(trpc.list.merchandiseItems.queryOptions());
  const [modal, setModal] = useState<{ id?: string } | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const { notify, feedback } = useAdminFeedback();
  const products = query.data || [];
  const categories = Array.from(
    new Set(products.map((item) => item.kategori).filter(Boolean)),
  );
  const visible = products.filter(
    (item) =>
      (!category || item.kategori === category) &&
      `${item.nama_produk || ""} ${item.kategori || ""}`
        .toLocaleLowerCase("id")
        .includes(search.toLocaleLowerCase("id")),
  );
  function invalidate() {
    void queryClient.invalidateQueries({
      queryKey: trpc.list.merchandiseItems.queryKey(),
    });
  }
  const remove = useMutation(
    trpc.delete.merchandise.mutationOptions({
      onSuccess: () => {
        invalidate();
        notify("Produk berhasil dihapus.");
      },
      onError: (error) => notify(error.message, true),
    }),
  );
  return (
    <>
      <PageHeading
        title="Merchandise"
        description="Kelola produk Escape yang tampil di beranda dan halaman Merchandise."
        action={
          <AdminButton variant="primary" onClick={() => setModal({})}>
            <AdminIcon name="plus" />
            Tambah produk
          </AdminButton>
        }
      />
      <section aria-label="Katalog produk">
        <SectionHeading title="Katalog produk" count={query.data?.length} />
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="cms-search">
            <AdminIcon name="search" />
            <input
              aria-label="Cari produk"
              className="cms-input"
              placeholder="Cari nama produk…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="cms-input sm:!w-52"
            aria-label="Filter kategori produk"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Semua kategori</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {value}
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
          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map((item) => (
              <article
                key={item.id}
                className="cms-card flex flex-col overflow-hidden"
              >
                <ContentImage
                  src={item.foto_url}
                  alt={item.nama_produk || "Produk Escape"}
                  className="aspect-[4/3]"
                />
                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="cms-muted text-xs">
                      {item.kategori || "Tanpa kategori"}
                    </span>
                    {item.is_active === false && (
                      <span className="cms-badge">Nonaktif</span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold leading-relaxed">
                    {item.nama_produk || "Produk tanpa nama"}
                  </h3>
                  <p className="mt-2 text-sm font-medium">
                    {item.harga || "Harga belum diatur"}
                  </p>
                  <div className="mt-auto pt-5">
                    <RowActions
                      name={item.nama_produk || "produk"}
                      onEdit={() => setModal({ id: item.id })}
                      onDelete={() => {
                        if (
                          confirm(
                            `Hapus produk “${item.nama_produk || "ini"}”?`,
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
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title={
              products.length ? "Produk tidak ditemukan" : "Belum ada produk"
            }
            description={
              products.length
                ? "Coba kata kunci atau kategori yang lain."
                : "Tambahkan produk pertama ke katalog merchandise Escape."
            }
          />
        )}
        {!query.isPending && !query.isError && (
          <p className="cms-muted mt-4 text-xs">
            Menampilkan {visible.length} dari {products.length} produk
          </p>
        )}
      </section>
      {modal && (
        <MerchandiseModal
          itemId={modal.id}
          onClose={() => setModal(null)}
          onSaved={() => {
            invalidate();
            notify("Produk berhasil disimpan.");
          }}
        />
      )}
      {feedback}
    </>
  );
}
