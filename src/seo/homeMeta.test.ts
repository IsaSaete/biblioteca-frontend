import indexHtml from "../../index.html?raw";
import { HOME_DESCRIPTION, HOME_TITLE } from "./homeMeta";

describe("Given the front page metadata", () => {
  describe("When it is compared with index.html", () => {
    it("Then the title and the description are the same", () => {
      expect(indexHtml).toContain(`<title>${HOME_TITLE}</title>`);
      expect(indexHtml.replace(/\s+/g, " ")).toContain(
        `name="description" content="${HOME_DESCRIPTION}"`,
      );
    });
  });
});
