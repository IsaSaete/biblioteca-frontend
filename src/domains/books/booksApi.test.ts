import { http, HttpResponse } from "msw";
import { createStore } from "../../store/store";
import { server } from "../../test/server";
import { booksApi, toBooksQueryString } from "./booksApi";

const baseUrl = import.meta.env.VITE_API_URL ?? "";

const savedBook = {
  id: "book-1",
  isbn: "9788437604947",
  title: "Cien años de soledad",
  authors: ["Gabriel García Márquez"],
  publisher: "Cátedra",
};
const ejemplar = {
  id: "ejemplar-1",
  bookId: "book-1",
  status: "pending",
  createdAt: "2026-10-20T10:00:00.000Z",
};

describe("Given the books API", () => {
  describe("When the library is requested with a sort and a cursor", () => {
    it("Then it sends them as query params and returns the mapped page", async () => {
      let search = "";
      server.use(
        http.get(`${baseUrl}/books`, ({ request }) => {
          search = new URL(request.url).search;
          return HttpResponse.json({
            items: [
              {
                book: savedBook,
                ejemplar: { ...ejemplar, overrides: { title: "Cien años" } },
              },
            ],
            nextCursor: "abc",
          });
        }),
      );
      const store = createStore();

      const result = await store.dispatch(
        booksApi.endpoints.getBooks.initiate({ sort: "alpha", cursor: "xyz" }),
      );

      expect(search).toBe("?sort=alpha&cursor=xyz");
      expect(result.data?.nextCursor).toBe("abc");
      expect(result.data?.items[0]).toMatchObject({
        title: "Cien años",
        ejemplarId: "ejemplar-1",
      });
    });
  });

  describe("When the library is requested without params", () => {
    it("Then no query string is sent", async () => {
      let search: string | null = null;
      server.use(
        http.get(`${baseUrl}/books`, ({ request }) => {
          search = new URL(request.url).search;
          return HttpResponse.json({ items: [], nextCursor: null });
        }),
      );

      await createStore().dispatch(booksApi.endpoints.getBooks.initiate());

      expect(search).toBe("");
    });
  });

  describe("When an ISBN is looked up", () => {
    it("Then it returns the unwrapped external book", async () => {
      server.use(
        http.get(`${baseUrl}/books/lookup-isbn`, ({ request }) => {
          expect(new URL(request.url).searchParams.get("isbn")).toBe(
            "9788437604947",
          );
          return HttpResponse.json({
            book: { title: "Cien años", authors: ["GGM"] },
          });
        }),
      );

      const result = await createStore().dispatch(
        booksApi.endpoints.lookupIsbn.initiate("9788437604947"),
      );

      expect(result.data).toEqual({ title: "Cien años", authors: ["GGM"] });
    });
  });

  describe("When the external catalog is searched", () => {
    it("Then it returns the list of books without the wrapper", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              { book: { title: "A", authors: ["X"] } },
              { book: { title: "B", authors: ["Y"] } },
            ],
          }),
        ),
      );

      const result = await createStore().dispatch(
        booksApi.endpoints.searchExternal.initiate("soledad"),
      );

      expect(result.data?.map((book) => book.title)).toEqual(["A", "B"]);
    });
  });

  describe("When a book is created", () => {
    it("Then it posts the body with the CSRF header and refetches the library", async () => {
      document.cookie = "csrfToken=csrf-123";
      let csrf: string | null = null;
      let body: unknown;
      let libraryRequests = 0;
      server.use(
        http.get(`${baseUrl}/books`, () => {
          libraryRequests += 1;
          return HttpResponse.json({ items: [], nextCursor: null });
        }),
        http.post(`${baseUrl}/books`, async ({ request }) => {
          csrf = request.headers.get("X-CSRF-Token");
          body = await request.json();
          return HttpResponse.json(
            { book: savedBook, ejemplar },
            { status: 201 },
          );
        }),
      );
      const store = createStore();
      const subscription = store.dispatch(
        booksApi.endpoints.getBooks.initiate(),
      );
      await subscription;

      const result = await store.dispatch(
        booksApi.endpoints.createBook.initiate({
          title: "Cien años de soledad",
          authors: ["Gabriel García Márquez"],
          publisher: "Cátedra",
          status: "pending",
        }),
      );
      await vi.waitFor(() => expect(libraryRequests).toBe(2));
      subscription.unsubscribe();

      expect(csrf).toBe("csrf-123");
      expect(body).toMatchObject({ publisher: "Cátedra", status: "pending" });
      expect(result).toMatchObject({
        data: { id: "book-1", status: "pending" },
      });
    });
  });

  describe("When the book is already in the library", () => {
    it("Then the error keeps the API code", async () => {
      server.use(
        http.post(`${baseUrl}/books`, () =>
          HttpResponse.json(
            {
              error: {
                code: "BOOK_ALREADY_IN_LIBRARY",
                message: "Ya lo tienes",
              },
            },
            { status: 409 },
          ),
        ),
      );

      const result = await createStoreCreate();

      expect(result.error).toMatchObject({
        status: 409,
        data: { error: { code: "BOOK_ALREADY_IN_LIBRARY" } },
      });
    });
  });
});

function createStoreCreate() {
  return createStore().dispatch(
    booksApi.endpoints.createBook.initiate({
      title: "T",
      authors: ["A"],
      publisher: "P",
    }),
  );
}

describe("Given the query string of GET /books", () => {
  describe("When there are no params", () => {
    it("Then it is empty", () => {
      expect(toBooksQueryString(undefined)).toBe("");
      expect(toBooksQueryString({})).toBe("");
    });
  });

  describe("When there are several tags", () => {
    it("Then each one goes in its own tag parameter, as the contract says", () => {
      const search = new URLSearchParams(
        toBooksQueryString({
          sort: "alpha",
          favorite: true,
          tags: ["Ciencia ficción", "Ensayo"],
        }),
      );

      expect(search.getAll("tag")).toEqual(["Ciencia ficción", "Ensayo"]);
      expect(search.get("sort")).toBe("alpha");
      expect(search.get("favorite")).toBe("true");
    });
  });

  describe("When there are several genres", () => {
    it("Then each one goes in its own genre parameter, as the contract says", () => {
      const search = new URLSearchParams(
        toBooksQueryString({
          genres: ["Poesía", "Ciencia ficción"],
          lent: true,
        }),
      );

      expect(search.getAll("genre")).toEqual(["Poesía", "Ciencia ficción"]);
      expect(search.get("lent")).toBe("true");
      expect(search.has("genres")).toBe(false);
    });
  });

  describe("When the books of a collection are requested", () => {
    it("Then the collection and the uncollected filter go as params", () => {
      expect(toBooksQueryString({ collection: "col-1" })).toBe(
        "?collection=col-1",
      );
      expect(toBooksQueryString({ uncollected: true })).toBe(
        "?uncollected=true",
      );
    });
  });

  describe("When a value is undefined", () => {
    it("Then it is left out", () => {
      expect(toBooksQueryString({ search: undefined, lent: true })).toBe(
        "?lent=true",
      );
    });
  });
});

describe("Given the genres in use", () => {
  describe("When they are requested", () => {
    it("Then it returns the genres with their count from GET /books/genres", async () => {
      server.use(
        http.get(`${baseUrl}/books/genres`, () =>
          HttpResponse.json({ items: [{ genre: "Poesía", count: 2 }] }),
        ),
      );

      const result = await createStore().dispatch(
        booksApi.endpoints.getBookGenres.initiate(),
      );

      expect(result.data).toEqual({ items: [{ genre: "Poesía", count: 2 }] });
    });
  });
});
