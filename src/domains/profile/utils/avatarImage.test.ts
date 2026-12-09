import type { AvatarSource } from "./avatarImage";
import {
  clampCrop,
  getCoverCrop,
  getZoom,
  MAX_ZOOM,
  moveCrop,
  getMinZoom,
  getRotatedSize,
  paintCrop,
  zoomCrop,
} from "./avatarImage";

describe("Given the crop of a profile photo", () => {
  describe("When the image is landscape", () => {
    it("Then it takes the centered square of the height", () => {
      const crop = getCoverCrop(400, 200);

      expect(crop).toEqual({ x: 100, y: 0, size: 200 });
    });
  });

  describe("When the image is portrait", () => {
    it("Then it takes the centered square of the width", () => {
      const crop = getCoverCrop(200, 500);

      expect(crop).toEqual({ x: 0, y: 150, size: 200 });
    });
  });

  describe("When the image is already square", () => {
    it("Then it takes all of it", () => {
      const crop = getCoverCrop(300, 300);

      expect(crop).toEqual({ x: 0, y: 0, size: 300 });
    });
  });
});

describe("Given the framing of a profile photo", () => {
  describe("When the crop is moved past the edge of the image", () => {
    it("Then it stays inside the image", () => {
      const crop = { x: 100, y: 0, size: 200 };

      const moved = moveCrop(crop, 500, -50, { width: 400, height: 200 });

      expect(moved).toEqual({ x: 200, y: 0, size: 200 });
    });
  });

  describe("When the crop is moved within the image", () => {
    it("Then it follows the movement", () => {
      const crop = { x: 0, y: 0, size: 100 };

      const moved = moveCrop(crop, 30, 20, { width: 400, height: 300 });

      expect(moved).toEqual({ x: 30, y: 20, size: 100 });
    });
  });

  describe("When the zoom doubles", () => {
    it("Then the square halves and keeps its center", () => {
      const crop = getCoverCrop(400, 200);

      const zoomed = zoomCrop(crop, 2, { width: 400, height: 200 });

      expect(zoomed).toEqual({ x: 150, y: 50, size: 100 });
      expect(getZoom(zoomed, { width: 400, height: 200 })).toBe(2);
    });
  });

  describe("When the zoom goes beyond the limits", () => {
    it("Then it is kept between 1 and the maximum", () => {
      const crop = getCoverCrop(200, 200);

      const tooClose = zoomCrop(crop, 50, { width: 200, height: 200 });
      const tooFar = zoomCrop(crop, 0.2, { width: 200, height: 200 });

      expect(getZoom(tooClose, { width: 200, height: 200 })).toBe(MAX_ZOOM);
      expect(tooFar).toEqual({ x: 0, y: 0, size: 200 });
    });
  });

  describe("When a crop falls partly outside the image", () => {
    it("Then it is pulled back inside", () => {
      const crop = { x: -20, y: 250, size: 100 };

      expect(clampCrop(crop, { width: 300, height: 300 })).toEqual({
        x: 0,
        y: 200,
        size: 100,
      });
    });
  });

  describe("When the photo is zoomed out", () => {
    it("Then the whole long side fits and no further", () => {
      const crop = getCoverCrop(400, 200);

      const zoomedOut = zoomCrop(crop, 0.1, { width: 400, height: 200 });

      expect(getMinZoom({ width: 400, height: 200 })).toBe(0.5);
      expect(zoomedOut).toEqual({ x: 0, y: -100, size: 400 });
    });
  });

  describe("When the zoomed-out crop is moved", () => {
    it("Then the photo can slide inside the frame but not leave it", () => {
      const crop = { x: 0, y: -100, size: 400 };
      const bounds = { width: 400, height: 200 };

      expect(moveCrop(crop, 0, 80, bounds)).toEqual({
        x: 0,
        y: -20,
        size: 400,
      });
      expect(moveCrop(crop, 0, 500, bounds)).toEqual({ x: 0, y: 0, size: 400 });
      expect(moveCrop(crop, 0, -500, bounds)).toEqual({
        x: 0,
        y: -200,
        size: 400,
      });
    });
  });
});

describe("Given the rotation of a photo", () => {
  describe("When it is turned an odd number of times", () => {
    it("Then width and height swap", () => {
      const size = { width: 400, height: 200 };

      expect(getRotatedSize(size, 1)).toEqual({ width: 200, height: 400 });
      expect(getRotatedSize(size, 2)).toEqual(size);
      expect(getRotatedSize(size, 3)).toEqual({ width: 200, height: 400 });
    });
  });
});

describe("Given the painting of a crop", () => {
  const source = {
    image: document.createElement("canvas"),
    width: 512,
    height: 256,
  } as unknown as AvatarSource;
  const setup = () => {
    const setTransform = vi.fn();
    const fillRect = vi.fn();
    const drawImage = vi.fn();
    const context = {
      setTransform,
      fillRect,
      drawImage,
    } as unknown as CanvasRenderingContext2D;

    return { context, setTransform, fillRect, drawImage };
  };

  describe("When the crop goes beyond the photo", () => {
    it("Then it fills the background and draws the photo shifted inside the frame", () => {
      const { context, setTransform, fillRect, drawImage } = setup();

      paintCrop(
        context,
        source,
        { crop: { x: 0, y: -128, size: 512 }, turns: 0, background: "#F5DED2" },
        256,
      );

      expect(context.fillStyle).toBe("#F5DED2");
      expect(fillRect).toHaveBeenCalledWith(0, 0, 256, 256);
      expect(setTransform).toHaveBeenCalledWith(0.5, 0, 0, 0.5, 0, 64);
      expect(drawImage).toHaveBeenCalledWith(source.image, 0, 0);
    });
  });

  describe("When the photo is turned once to the right", () => {
    it("Then it is drawn with the matching 90° matrix", () => {
      const { context, setTransform } = setup();

      paintCrop(
        context,
        source,
        { crop: { x: 0, y: 0, size: 256 }, turns: 1, background: "#F5DED2" },
        256,
      );

      expect(setTransform).toHaveBeenCalledWith(0, 1, -1, 0, 256, 0);
    });
  });
});
