# tRPC CRUDL mapping

Escape follows the action-first router structure in `Documents/sevenpreneur`.
`_app.ts` registers `create`, `read`, `update`, `delete`, and `list`. Each action
router explicitly maps procedures exported by a feature's `<action>.<feature>.ts`.
Shared input schemas and field mappings live in `schema.<feature>.ts`.

## Admin CMS

All endpoints below use `adminProcedure`: a valid Neon Auth session and an email
in `public.admin_users` are required. C/U/D are mutations; R/L are queries.

| Resource | Create | Read | Update | Delete | List |
| --- | --- | --- | --- | --- | --- |
| Events | `create.event` | `read.event` | `update.event` | `delete.event` | `list.events` |
| Merchandise | `create.merchandise` | `read.merchandise` | `update.merchandise` | `delete.merchandise` | `list.merchandiseItems` |
| Playlists | `create.playlist` | `read.playlist` | `update.playlist` | `delete.playlist` | `list.playlists` |
| Hero per page | `create.hero` | `read.hero` | `update.hero` | — | — |
| Promotional banner | `create.banner` | `read.bannerAdmin` | `update.banner` | — | — |
| R2 presigned upload | `create.uploadURL` | — | — | — | — |

- Event, merchandise, and playlist reads/deletes take `{ id: UUID }`; updates
  require the ID plus the form payload. Creates take only the form payload.
- Event timestamps must be ISO 8601 with a timezone, and the end cannot precede
  the start. Featuring an event clears other featured events in the same transaction.
- `read.hero` takes `{ pageContext }`. Hero create/update take `page_context`
  (`dashboard`, `offline`, or `online`) plus display fields; that unique context
  identifies the row to update. Updating a missing hero does not create it.
- `read.bannerAdmin` reads the first banner. Updating it requires its integer ID.
- Read procedures return `null` when no row exists. The CMS selects create when
  no row/ID exists and update when editing an existing row. A failed update never
  falls back to creating a row.
- `create.uploadURL` validates folder, MIME type, extension, and size, returning
  `{ uploadUrl, publicUrl }`. The browser uploads through the presigned URL.

## Public queries

| Endpoint | Result |
| --- | --- |
| `read.featuredEvent` | Featured/active event, with the existing fallback behavior |
| `list.pastEvents` | Ended events |
| `read.heroByContext` | Display hero with linked event fallbacks; input `{ pageContext }` |
| `read.banner` | First promotional banner |
| `list.merchandiseItemsPublic` | Active merchandise items |
| `list.playlistsPublic` | Active playlists |

Public Server Components may also continue using `src/lib/queries.ts` directly.

## Client usage

```tsx
const trpc = useTRPC();
const queryClient = useQueryClient();
const events = useQuery(trpc.list.events.queryOptions());
const remove = useMutation(trpc.delete.event.mutationOptions({
  onSuccess: () => queryClient.invalidateQueries({
    queryKey: trpc.list.events.queryKey(),
  }),
}));

// Imperative modal calls through useTRPCClient():
await trpcClient.create.event.mutate(payload);
await trpcClient.update.event.mutate({ ...payload, id });
await trpcClient.read.event.query({ id });
```

## Previous endpoint names

| Previous | Current |
| --- | --- |
| `event.save` | `create.event` / `update.event` |
| `event.byId` / `event.list` / `event.delete` | `read.event` / `list.events` / `delete.event` |
| `event.featured` / `event.past` | `read.featuredEvent` / `list.pastEvents` |
| `merchandise.save` | `create.merchandise` / `update.merchandise` |
| `merchandise.byId` / `merchandise.list` / `merchandise.delete` | `read.merchandise` / `list.merchandiseItems` / `delete.merchandise` |
| `merchandise.listPublic` | `list.merchandiseItemsPublic` |
| `playlist.save` | `create.playlist` / `update.playlist` |
| `playlist.byId` / `playlist.list` / `playlist.delete` | `read.playlist` / `list.playlists` / `delete.playlist` |
| `playlist.listPublic` | `list.playlistsPublic` |
| `hero.save` | `create.hero` / `update.hero` |
| `hero.getAdmin` / `hero.getByContext` | `read.hero` / `read.heroByContext` |
| `banner.save` | `create.banner` / `update.banner` |
| `banner.get` | `read.banner` (public), `read.bannerAdmin` (CMS) |
| `storage.createUploadUrl` | `create.uploadURL` |

The previous names are removed. Deploy API and CMS together. This is an API
refactor and requires no database schema migration.
