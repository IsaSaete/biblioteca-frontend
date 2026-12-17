import { blobToDataUrl } from "./blobToDataUrl";

describe("Given a file in memory to show as an image", () => {
  describe("When it is converted", () => {
    it("Then a data URL with its type and content is returned", async () => {
      const url = await blobToDataUrl(
        new Blob(["hola"], { type: "image/png" }),
      );

      expect(url).toBe("data:image/png;base64,aG9sYQ==");
    });
  });
});
