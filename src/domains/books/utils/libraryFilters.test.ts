import {
  hasActiveFilters,
  parseLibraryFilters,
  toBooksParams,
  toSearchParams,
} from "./libraryFilters";

describe("Given the library filters in the URL", () => {
  describe("When the URL has no filters", () => {
    it("Then the default order is used, nothing is filtered and no params are sent", () => {
      const filters = parseLibraryFilters(new URLSearchParams());

      expect(filters).toEqual({
        sort: "recent",
        favorite: false,
        lent: false,
        untagged: false,
        tags: [],
        genres: [],
      });
      expect(hasActiveFilters(filters)).toBe(false);
      expect(toBooksParams(filters)).toBeUndefined();
      expect(toSearchParams(filters).toString()).toBe("");
    });
  });

  describe("When the URL has an order, a favorite filter and a tag", () => {
    it("Then they are read, sent to the API and written back to the URL", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams("sort=alpha&favorite=true&tag=Poesía"),
      );

      expect(filters).toMatchObject({
        sort: "alpha",
        favorite: true,
        tags: ["Poesía"],
      });
      expect(hasActiveFilters(filters)).toBe(true);
      expect(toBooksParams(filters)).toEqual({
        sort: "alpha",
        favorite: true,
        tags: ["Poesía"],
      });
      expect(
        new URLSearchParams(toSearchParams(filters)).getAll("tag"),
      ).toEqual(["Poesía"]);
    });
  });

  describe("When the URL asks for any of the four orders", () => {
    it.each(["recent", "oldest", "alpha", "alpha_desc"])(
      "Then %s is kept",
      (sort) => {
        const filters = parseLibraryFilters(
          new URLSearchParams(`sort=${sort}`),
        );

        expect(filters.sort).toBe(sort);
      },
    );
  });

  describe("When the URL asks for an unknown order", () => {
    it("Then it falls back to the default order", () => {
      const filters = parseLibraryFilters(new URLSearchParams("sort=random"));

      expect(filters.sort).toBe("recent");
    });
  });

  describe("When the URL combines «Sin catalogar» with a tag", () => {
    it("Then only «Sin catalogar» is kept, as the contract does not combine them", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams("untagged=true&tag=Poesía"),
      );

      expect(filters.untagged).toBe(true);
      expect(filters.tags).toEqual([]);
      expect(toBooksParams(filters)).toEqual({ untagged: true });
    });
  });
});

describe("Given several tags in the URL", () => {
  describe("When the URL repeats the tag parameter", () => {
    it("Then all of them are read, sent to the API and written back, in order", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams("tag=Poesía&tag=Ensayo"),
      );

      expect(filters.tags).toEqual(["Poesía", "Ensayo"]);
      expect(hasActiveFilters(filters)).toBe(true);
      expect(toBooksParams(filters)).toEqual({ tags: ["Poesía", "Ensayo"] });
      expect(toSearchParams(filters).getAll("tag")).toEqual([
        "Poesía",
        "Ensayo",
      ]);
    });
  });

  describe("When the URL has empty, repeated or too many tags", () => {
    it("Then the empty and the repeated ones (ignoring case) are dropped, and only five are kept", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams(
          "tag=&tag=a&tag=A&tag=b&tag=c&tag=d&tag=e&tag=f&tag=g",
        ),
      );

      expect(filters.tags).toEqual(["a", "b", "c", "d", "e"]);
    });
  });
});

describe("Given the lent filter in the URL", () => {
  describe("When the URL has lent=true", () => {
    it("Then it is read, counts as an active filter, goes to the API and back to the URL", () => {
      const filters = parseLibraryFilters(new URLSearchParams("lent=true"));

      expect(filters.lent).toBe(true);
      expect(hasActiveFilters(filters)).toBe(true);
      expect(toBooksParams(filters)).toEqual({ lent: true });
      expect(toSearchParams(filters).toString()).toBe("lent=true");
    });
  });

  describe("When the URL has lent=false or a wrong value", () => {
    it.each(["lent=false", "lent=sí"])("Then %s does not filter", (query) => {
      const filters = parseLibraryFilters(new URLSearchParams(query));

      expect(filters.lent).toBe(false);
      expect(toBooksParams(filters)).toBeUndefined();
    });
  });
});

describe("Given the genre filters in the URL", () => {
  describe("When the URL has repeated genres", () => {
    it("Then they are read, sent to the API and written back, in the same order", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams("genre=Poes%C3%ADa&genre=Terror"),
      );

      expect(filters.genres).toEqual(["Poesía", "Terror"]);
      expect(hasActiveFilters(filters)).toBe(true);
      expect(toBooksParams(filters)).toEqual({ genres: ["Poesía", "Terror"] });
      expect(toSearchParams(filters).getAll("genre")).toEqual([
        "Poesía",
        "Terror",
      ]);
    });
  });

  describe("When the URL has empty, repeated or too many genres", () => {
    it("Then empty ones and repeats (ignoring case) are dropped and only three are kept", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams(
          "genre=&genre=Terror&genre=terror&genre=Humor&genre=Poesía&genre=Teatro",
        ),
      );

      expect(filters.genres).toEqual(["Terror", "Humor", "Poesía"]);
    });
  });

  describe("When genres are combined with «Sin catalogar»", () => {
    it("Then both are kept, because the contract only separates untagged from tags", () => {
      const filters = parseLibraryFilters(
        new URLSearchParams("untagged=true&genre=Terror"),
      );

      expect(filters).toMatchObject({ untagged: true, genres: ["Terror"] });
    });
  });
});
