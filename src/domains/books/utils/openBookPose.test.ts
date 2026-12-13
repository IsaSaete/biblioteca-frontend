import { computeOpenBookPose, OPEN_DEPTH, PERSPECTIVE } from "./openBookPose";

const MAGNIFICATION = PERSPECTIVE / (PERSPECTIVE - OPEN_DEPTH);

const base = {
  width: 140,
  height: 210,
  origin: { x: 100, y: 300 },
  viewport: { width: 390, height: 800 },
  cardHeight: 190,
  isFlipped: false,
  maxCoverWidth: 10_000,
};

describe("Given the place of an open book", () => {
  describe("When the book is opened", () => {
    it("Then it comes toward the user, slightly turned, and is scaled to the free space", () => {
      const pose = computeOpenBookPose(base);

      expect(pose.transform).toContain("rotateY(18deg)");
      expect(pose.transform).toContain("170px");
      expect(pose.scale).toBeGreaterThan(1);
    });
  });

  describe("When the book is flipped", () => {
    it("Then the back is shown almost face-on, in the same place", () => {
      const front = computeOpenBookPose(base);
      const back = computeOpenBookPose({ ...base, isFlipped: true });

      expect(back.transform).toContain("rotateY(162deg)");
      expect(back.scale).toBe(front.scale);
      expect(back.shadow.top).toBe(front.shadow.top);
    });
  });

  describe("When the cover image is small", () => {
    it("Then the book is not enlarged beyond what the image can bear", () => {
      const pose = computeOpenBookPose({ ...base, maxCoverWidth: 180 });

      // Con la perspectiva el libro se ve mayor de lo que se dibuja.
      expect(pose.scale * MAGNIFICATION * base.width).toBeCloseTo(180, 5);
    });
  });

  describe("When the screen is very small", () => {
    it("Then the book never shrinks below the minimum scale", () => {
      const pose = computeOpenBookPose({
        ...base,
        viewport: { width: 320, height: 380 },
      });

      expect(pose.scale).toBe(0.6);
    });
  });

  describe("When the card is taller", () => {
    it("Then the book gets less room", () => {
      const viewport = { width: 390, height: 600 };
      const short = computeOpenBookPose({ ...base, viewport, cardHeight: 150 });
      const tall = computeOpenBookPose({ ...base, viewport, cardHeight: 260 });

      expect(tall.scale).toBeLessThan(short.scale);
    });
  });
});
