import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AvatarCropper from "./AvatarCropper";
import type { AvatarSource } from "../../utils/avatarImage";

// Una imagen de 400×200: solo importan sus medidas.
const source = {
  image: document.createElement("canvas"),
  width: 400,
  height: 200,
} as unknown as AvatarSource;

const setup = (isSaving = false) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <AvatarCropper
      source={source}
      isSaving={isSaving}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );

  return { onConfirm, onCancel, typist: userEvent.setup() };
};

describe("Given the framing of the profile photo", () => {
  describe("When a screen reader reaches the frame", () => {
    it("Then it is told how to move the photo with the keyboard", () => {
      setup();

      expect(
        screen.getByRole("group", { name: "Encuadre de la foto" }),
      ).toHaveAccessibleDescription("Muévela con las flechas del teclado.");
    });
  });

  describe("When the user saves without touching anything", () => {
    it("Then the largest centered square is confirmed", async () => {
      const { onConfirm, typist } = setup();

      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 100, y: 0, size: 200 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user moves the photo with the arrow keys", () => {
    it("Then the confirmed square has moved and cannot leave the image", async () => {
      const { onConfirm, typist } = setup();
      screen.getByRole("group", { name: "Encuadre de la foto" }).focus();

      await typist.keyboard("{ArrowLeft}{ArrowLeft}");
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 80, y: 0, size: 200 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user changes the zoom", () => {
    it("Then the confirmed square is smaller around the same center", async () => {
      const { onConfirm, typist } = setup();
      const zoom = screen.getByRole("slider", { name: "Zoom" });

      fireEvent.change(zoom, { target: { value: 2 } });
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 150, y: 50, size: 100 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user zooms out", () => {
    it("Then the whole photo fits and the minimum is the long side", async () => {
      const { onConfirm, typist } = setup();
      const zoom = screen.getByRole("slider", { name: "Zoom" });

      fireEvent.change(zoom, { target: { value: 0.1 } });
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(zoom).toHaveAttribute("min", "0.5");
      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 0, y: -100, size: 400 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user rotates the photo", () => {
    it("Then the frame is recentered on the rotated photo and the turn is confirmed", async () => {
      const { onConfirm, typist } = setup();

      await typist.click(
        screen.getByRole("button", { name: "Girar a la derecha" }),
      );
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 0, y: 100, size: 200 },
        turns: 1,
        background: expect.any(String),
      });
    });
  });

  describe("When the user rotates to the left", () => {
    it("Then the turn counts backwards: three to the right", async () => {
      const { onConfirm, typist } = setup();

      await typist.click(
        screen.getByRole("button", { name: "Girar a la izquierda" }),
      );
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 0, y: 100, size: 200 },
        turns: 3,
        background: expect.any(String),
      });
    });
  });

  describe("When the user rotates four times", () => {
    it("Then the photo is back to its original orientation", async () => {
      const { onConfirm, typist } = setup();
      const rotate = screen.getByRole("button", {
        name: "Girar a la derecha",
      });

      for (let turn = 0; turn < 4; turn += 1) {
        await typist.click(rotate);
      }
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 100, y: 0, size: 200 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user drags the photo", () => {
    it("Then the square moves the opposite way, in image pixels", async () => {
      const { onConfirm, typist } = setup();
      const framing = screen.getByRole("group", {
        name: "Encuadre de la foto",
      });
      // jsdom no calcula medidas: el encuadre mide 100 px en pantalla.
      framing.getBoundingClientRect = () => ({ width: 100 }) as DOMRect;
      framing.setPointerCapture = vi.fn();

      fireEvent.pointerDown(framing, {
        clientX: 50,
        clientY: 50,
        pointerId: 1,
      });
      fireEvent.pointerMove(framing, {
        clientX: 60,
        clientY: 50,
        pointerId: 1,
      });
      await typist.click(screen.getByRole("button", { name: "Guardar foto" }));

      // 10 px de pantalla = 20 px de imagen (200 / 100), hacia la izquierda.
      expect(onConfirm).toHaveBeenCalledWith({
        crop: { x: 80, y: 0, size: 200 },
        turns: 0,
        background: expect.any(String),
      });
    });
  });

  describe("When the user cancels", () => {
    it("Then it asks to close without confirming", async () => {
      const { onConfirm, onCancel, typist } = setup();

      await typist.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onConfirm).not.toHaveBeenCalled();
    });
  });

  describe("When the photo is being saved", () => {
    it("Then the actions are disabled", () => {
      setup(true);

      expect(screen.getByRole("button", { name: "Guardando…" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Girar a la izquierda" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Girar a la derecha" }),
      ).toBeDisabled();
    });
  });
});
