import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "../../api/baseQueryWithReauth";
import { booksApi } from "../books/booksApi";
import type { BookStatus } from "../books/dto/BookStatus";
import type { LibraryBook } from "../books/dto/LibraryBook";
import type { Collection } from "../collections/dto/Collection";
import type { GetCollectionsResponse } from "../collections/dto/GetCollectionsResponse";
import { mapBookEntryToLibraryBook } from "../books/utils/mapBookEntryToLibraryBook";
import type { AcquireWishlistItemResponse } from "./dto/AcquireWishlistItemResponse";
import type { AddToWishlistRequest } from "./dto/AddToWishlistRequest";
import type { GetWishlistParams } from "./dto/GetWishlistParams";
import type { GetWishlistResponse } from "./dto/GetWishlistResponse";
import type { WishlistItem } from "./dto/WishlistItem";

export const wishlistApi = createApi({
  reducerPath: "wishlistApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Wishlist", "WishlistCollection"],
  endpoints: (builder) => ({
    // Tandas fijas de 24; `nextCursor` es opaco y `null` indica que no hay más.
    getWishlist: builder.query<GetWishlistResponse, GetWishlistParams | void>({
      query: (params) => ({ url: "/wishlist", params: params ?? undefined }),
      providesTags: ["Wishlist"],
    }),
    // Colecciones de la lista de deseos (D-102), aparte de las de la biblioteca.
    getWishlistCollections: builder.query<GetCollectionsResponse, void>({
      query: () => "/wishlist/collections",
      providesTags: ["WishlistCollection"],
    }),
    createWishlistCollection: builder.mutation<Collection, string>({
      query: (name) => ({
        url: "/wishlist/collections",
        method: "POST",
        body: { name },
      }),
      transformResponse: (response: { collection: Collection }) =>
        response.collection,
      invalidatesTags: ["WishlistCollection"],
    }),
    renameWishlistCollection: builder.mutation<
      Collection,
      { id: string; name: string }
    >({
      query: ({ id, name }) => ({
        url: `/wishlist/collections/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { name },
      }),
      transformResponse: (response: { collection: Collection }) =>
        response.collection,
      invalidatesTags: ["WishlistCollection"],
    }),
    deleteWishlistCollection: builder.mutation<void, string>({
      query: (id) => ({
        url: `/wishlist/collections/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      // Sus libros quedan sin colección.
      invalidatesTags: ["WishlistCollection", "Wishlist"],
    }),
    // `null` lo saca de la colección en la que esté.
    setWishlistItemCollection: builder.mutation<
      WishlistItem,
      { id: string; collectionId: string | null }
    >({
      query: ({ id, collectionId }) => ({
        url: `/wishlist/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { collectionId },
      }),
      transformResponse: (response: { item: WishlistItem }) => response.item,
      invalidatesTags: ["Wishlist", "WishlistCollection"],
    }),
    addToWishlist: builder.mutation<WishlistItem, AddToWishlistRequest>({
      query: (body) => ({ url: "/wishlist", method: "POST", body }),
      transformResponse: (response: { item: WishlistItem }) => response.item,
      invalidatesTags: ["Wishlist", "WishlistCollection"],
    }),
    // Una nota vacía la borra en el servidor.
    updateWishlistNote: builder.mutation<
      WishlistItem,
      { id: string; note: string | null }
    >({
      query: ({ id, note }) => ({
        url: `/wishlist/${encodeURIComponent(id)}`,
        method: "PATCH",
        body: { note },
      }),
      transformResponse: (response: { item: WishlistItem }) => response.item,
      invalidatesTags: ["Wishlist"],
    }),
    removeFromWishlist: builder.mutation<void, string>({
      query: (id) => ({
        url: `/wishlist/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Wishlist", "WishlistCollection"],
    }),
    // «Ya lo tengo»: el deseado pasa a la biblioteca, así que la lista de
    // libros cambia (las cifras de Inicio se piden de nuevo al volver a ella).
    acquireWishlistItem: builder.mutation<
      LibraryBook,
      { id: string; status?: BookStatus }
    >({
      query: ({ id, status }) => ({
        url: `/wishlist/${encodeURIComponent(id)}/acquire`,
        method: "POST",
        body: status ? { status } : {},
      }),
      transformResponse: (response: AcquireWishlistItemResponse) =>
        mapBookEntryToLibraryBook(response),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(booksApi.util.invalidateTags(["Book"]));
        } catch {
          // Sin cambios que reflejar si el servidor rechaza la petición.
        }
      },
      invalidatesTags: ["Wishlist", "WishlistCollection"],
    }),
  }),
});

export const {
  useGetWishlistQuery,
  useGetWishlistCollectionsQuery,
  useCreateWishlistCollectionMutation,
  useRenameWishlistCollectionMutation,
  useDeleteWishlistCollectionMutation,
  useSetWishlistItemCollectionMutation,
  useAddToWishlistMutation,
  useUpdateWishlistNoteMutation,
  useRemoveFromWishlistMutation,
  useAcquireWishlistItemMutation,
} = wishlistApi;
