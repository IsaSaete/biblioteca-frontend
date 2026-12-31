import { http, HttpResponse } from "msw";
import { server } from "./server";

const baseUrl = import.meta.env.VITE_API_URL ?? "";

interface FakeItem {
  title: string;
  collectionId?: string;
}

interface FakeOptions {
  items?: FakeItem[];
  collections?: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// Una lista de deseos con memoria para MSW: los cambios se ven al volver a
// pedirla, como con el servidor. El id de una colección es `col-<posición>` y el
// de un libro, `item-<posición>`, empezando en 1.
export const fakeWishlist = ({
  items = [],
  collections = [],
}: FakeOptions = {}) => {
  const state = {
    items: items.map((item, index) => ({ id: `item-${index + 1}`, ...item })),
    collections: collections.map((name, index) => ({
      id: `col-${index + 1}`,
      name,
    })),
    listQueries: [] as string[],
  };

  const toItem = (item: (typeof state.items)[number]) => ({
    id: item.id,
    book: {
      id: `book-${item.id}`,
      title: item.title,
      authors: ["Autora"],
      publisher: "Editorial",
    },
    ...(item.collectionId && { collectionId: item.collectionId }),
    createdAt: "2026-10-27T10:00:00.000Z",
  });

  const toCollection = (collection: { id: string; name: string }) => ({
    ...collection,
    count: state.items.filter((item) => item.collectionId === collection.id)
      .length,
    coverUrls: [],
  });

  server.use(
    http.get(`${baseUrl}/wishlist/collections`, () =>
      HttpResponse.json({
        items: state.collections.map(toCollection),
        uncollectedCount: state.items.filter((item) => !item.collectionId)
          .length,
      }),
    ),
    http.post(`${baseUrl}/wishlist/collections`, async ({ request }) => {
      const body: unknown = await request.json();
      const collection = {
        id: `col-${state.collections.length + 1}`,
        name: isRecord(body) ? String(body.name) : "",
      };
      state.collections.push(collection);

      return HttpResponse.json(
        { collection: toCollection(collection) },
        { status: 201 },
      );
    }),
    http.delete(`${baseUrl}/wishlist/collections/:id`, ({ params }) => {
      state.collections = state.collections.filter(
        (collection) => collection.id !== params.id,
      );

      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${baseUrl}/wishlist`, ({ request }) => {
      const url = new URL(request.url);
      const collection = url.searchParams.get("collection");
      const uncollected = url.searchParams.get("uncollected") === "true";
      state.listQueries.push(url.search);
      const found = state.items.filter(
        (item) =>
          (!collection || item.collectionId === collection) &&
          (!uncollected || !item.collectionId),
      );

      return HttpResponse.json({
        items: found.map(toItem),
        nextCursor: null,
        total: found.length,
      });
    }),
    http.patch(`${baseUrl}/wishlist/:id`, async ({ params, request }) => {
      const body: unknown = await request.json();
      const item = state.items.find((entry) => entry.id === params.id);

      if (!item || !isRecord(body)) {
        return new HttpResponse(null, { status: 404 });
      }

      item.collectionId =
        typeof body.collectionId === "string" ? body.collectionId : undefined;

      return HttpResponse.json({ item: toItem(item) });
    }),
  );

  return state;
};
