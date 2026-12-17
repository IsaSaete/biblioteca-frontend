import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "../../api/baseQueryWithReauth";
import type { BookEntry } from "./dto/BookEntry";
import type { Collection } from "../collections/dto/Collection";
import type { GetCollectionsResponse } from "../collections/dto/GetCollectionsResponse";
import type { CreateBookRequest } from "./dto/CreateBookRequest";
import type { ExternalBook } from "./dto/ExternalBook";
import type { GetBookGenresResponse } from "./dto/GetBookGenresResponse";
import type { GetBookTagsResponse } from "./dto/GetBookTagsResponse";
import type { GetBooksParams } from "./dto/GetBooksParams";
import type { GetBooksResponse } from "./dto/GetBooksResponse";
import type { GetRandomBookParams } from "./dto/GetRandomBookParams";
import type { LibraryBook } from "./dto/LibraryBook";
import type { LookupIsbnResponse } from "./dto/LookupIsbnResponse";
import type { UpdateEjemplarRequest } from "./dto/UpdateEjemplarRequest";
import type { UpdateEjemplarResponse } from "./dto/UpdateEjemplarResponse";
import type { SearchExternalResponse } from "./dto/SearchExternalResponse";
import { mapBookEntryToLibraryBook } from "./utils/mapBookEntryToLibraryBook";

export interface BooksPage {
  items: LibraryBook[];
  nextCursor: string | null;
  total: number;
}

// Los parámetros de `GET /books` como cadena de consulta. Las etiquetas van
// repetidas (`tag=a&tag=b`) y los géneros también (`genre=a&genre=b`), que es lo
// que espera el contrato: el objeto
// `params` de RTK Query las uniría con comas.
export const toBooksQueryString = (params: GetBooksParams | void): string => {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params ?? {})) {
    if (key === "tags" || key === "genres" || value === undefined) {
      continue;
    }

    search.set(key, String(value));
  }
  for (const tag of params?.tags ?? []) {
    search.append("tag", tag);
  }

  for (const genre of params?.genres ?? []) {
    search.append("genre", genre);
  }

  const text = search.toString();

  return text ? `?${text}` : "";
};

export const booksApi = createApi({
  reducerPath: "booksApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Book", "Collection"],
  endpoints: (builder) => ({
    // Tandas fijas de 24; `nextCursor` es opaco y `null` indica que no hay más.
    getBooks: builder.query<BooksPage, GetBooksParams | void>({
      query: (params) => ({ url: `/books${toBooksQueryString(params)}` }),
      transformResponse: (response: GetBooksResponse): BooksPage => ({
        items: response.items.map(mapBookEntryToLibraryBook),
        nextCursor: response.nextCursor,
        total: response.total,
      }),
      providesTags: ["Book"],
    }),
    // Colecciones del usuario (D-084). Comparten la caché con los libros: al
    // asignar, quitar o borrar un libro cambian los recuentos y las portadas, y
    // al borrar una colección cambia la de sus libros.
    getCollections: builder.query<GetCollectionsResponse, void>({
      query: () => "/collections",
      providesTags: ["Collection"],
    }),
    createCollection: builder.mutation<Collection, string>({
      query: (name) => ({
        url: "/collections",
        method: "POST",
        body: { name },
      }),
      transformResponse: (response: { collection: Collection }) =>
        response.collection,
      invalidatesTags: ["Collection"],
    }),
    renameCollection: builder.mutation<
      Collection,
      { id: string; name: string }
    >({
      query: ({ id, name }) => ({
        url: `/collections/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { name },
      }),
      transformResponse: (response: { collection: Collection }) =>
        response.collection,
      invalidatesTags: ["Collection"],
    }),
    deleteCollection: builder.mutation<void, string>({
      query: (id) => ({
        url: `/collections/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Collection", "Book"],
    }),
    // Alimenta el selector de etiquetas del filtro: solo las que están en uso.
    getBookGenres: builder.query<GetBookGenresResponse, void>({
      query: () => "/books/genres",
      providesTags: ["Book"],
    }),
    getBookTags: builder.query<GetBookTagsResponse, void>({
      query: () => "/books/tags",
      providesTags: ["Book"],
    }),
    getBook: builder.query<LibraryBook, string>({
      query: (bookId) => `/books/${encodeURIComponent(bookId)}`,
      transformResponse: (response: BookEntry) =>
        mapBookEntryToLibraryBook(response),
      providesTags: (_result, _error, bookId) => [{ type: "Book", id: bookId }],
    }),
    // Un libro al azar de la biblioteca, nunca uno prestado (huevo de Pascua de
    // agitar el móvil). No se guarda en caché: cada llamada debe poder dar otro.
    getRandomBook: builder.query<LibraryBook, GetRandomBookParams | void>({
      query: (params) => ({
        url: "/books/random",
        params: params ?? undefined,
      }),
      transformResponse: (response: BookEntry) =>
        mapBookEntryToLibraryBook(response),
      keepUnusedDataFor: 0,
    }),
    // Cada consulta gasta cuota del proveedor (30/min por usuario): se usan los
    // hooks `lazy` para lanzarlas solo con un ISBN completo, y la caché evita
    // repetir la misma consulta.
    lookupIsbn: builder.query<ExternalBook, string>({
      query: (isbn) => ({ url: "/books/lookup-isbn", params: { isbn } }),
      transformResponse: (response: LookupIsbnResponse) => response.book,
    }),
    searchExternal: builder.query<ExternalBook[], string>({
      query: (q) => ({ url: "/books/search-external", params: { q } }),
      transformResponse: (response: SearchExternalResponse) =>
        response.results.map(({ book }) => book),
    }),
    createBook: builder.mutation<LibraryBook, CreateBookRequest>({
      query: (body) => ({ url: "/books", method: "POST", body }),
      transformResponse: (response: BookEntry) =>
        mapBookEntryToLibraryBook(response),
      invalidatesTags: ["Book", "Collection"],
    }),
    deleteBook: builder.mutation<void, string>({
      query: (bookId) => ({
        url: `/books/${encodeURIComponent(bookId)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Book", "Collection"],
    }),
    // Favorito y estado se reflejan al instante en la ficha y se deshacen si el
    // servidor rechaza el cambio; el resto de campos esperan a la respuesta.
    updateEjemplar: builder.mutation<
      UpdateEjemplarResponse,
      { bookId: string; changes: UpdateEjemplarRequest }
    >({
      query: ({ bookId, changes }) => ({
        url: `/books/${encodeURIComponent(bookId)}/ejemplar`,
        method: "PATCH",
        body: changes,
      }),
      async onQueryStarted({ bookId, changes }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          booksApi.util.updateQueryData("getBook", bookId, (book) => {
            if (changes.favorite !== undefined) {
              book.favorite = changes.favorite;
            }
            if (changes.status !== undefined) {
              book.status = changes.status;
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (_result, _error, { bookId }) => [
        { type: "Book", id: bookId },
        "Book",
        "Collection",
      ],
    }),
  }),
});

export const {
  useGetBooksQuery,
  useGetCollectionsQuery,
  useCreateCollectionMutation,
  useRenameCollectionMutation,
  useDeleteCollectionMutation,
  useGetBookGenresQuery,
  useGetBookTagsQuery,
  useGetBookQuery,
  useLazyGetRandomBookQuery,
  useLazyLookupIsbnQuery,
  useSearchExternalQuery,
  useCreateBookMutation,
  useUpdateEjemplarMutation,
  useDeleteBookMutation,
} = booksApi;
