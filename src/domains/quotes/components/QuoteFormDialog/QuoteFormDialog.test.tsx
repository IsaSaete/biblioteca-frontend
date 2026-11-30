import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import QuoteFormDialog from "./QuoteFormDialog";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const recognizeText = vi.fn();

vi.mock("../../ocr/recognizeText", () => ({
  recognizeText: (...args: unknown[]) => recognizeText(...args),
}));

const fileToCanvas = vi.fn();

vi.mock("../../ocr/fileToCanvas", () => ({
  fileToCanvas: (...args: unknown[]) => fileToCanvas(...args),
}));

const stopTrack = vi.fn();
const getUserMedia = vi.fn();

const stubCamera = () => {
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] });
  Object.defineProperty(navigator, "mediaDevices", {
    value: {
      getUserMedia,
      enumerateDevices: () => Promise.resolve([{ kind: "videoinput" }]),
    },
    configurable: true,
  });
};

const routes = [
  {
    path: "/",
    element: (
      <QuoteFormDialog
        ejemplarId="ejemplar-1"
        bookTitle="1984"
        onClose={() => undefined}
      />
    ),
  },
];

describe("Given the add quote dialog on a device with a camera", () => {
  beforeEach(() => {
    recognizeText.mockReset();
    getUserMedia.mockReset();
    stopTrack.mockReset();
    stubCamera();
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", {
      value: 3000,
      configurable: true,
    });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", {
      value: 4000,
      configurable: true,
    });
    HTMLCanvasElement.prototype.getContext = vi
      .fn()
      .mockReturnValue({ drawImage: vi.fn() });
  });
  afterEach(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: undefined,
      configurable: true,
    }),
  );

  describe("When the dialog opens", () => {
    it("Then it offers the camera, uploading a photo and writing it by hand", async () => {
      renderRoutes(routes, ["/"]);

      expect(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Subir una foto" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Escribir manualmente" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user scans a quote and it is read", () => {
    it("Then the text is shown to review and it is saved as ocr only after confirming", async () => {
      let body: unknown;
      recognizeText.mockResolvedValue("Muchos años después");
      server.use(
        http.post(`${baseUrl}/quotes`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ quote: {} }, { status: 201 });
        }),
      );

      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Capturar" })).toBeEnabled(),
      );
      await user.click(screen.getByRole("button", { name: "Capturar" }));
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );

      const text = await screen.findByLabelText("Cita");
      expect(text).toHaveValue("Muchos años después");
      expect(body).toBeUndefined();
      await user.type(text, " corregido");
      await user.click(screen.getByRole("button", { name: "Guardar cita" }));

      await waitFor(() =>
        expect(body).toEqual({
          ejemplarId: "ejemplar-1",
          text: "Muchos años después corregido",
          origin: "ocr",
        }),
      );
      expect(stopTrack).toHaveBeenCalled();
    });
  });

  describe("When the viewfinder opens", () => {
    it("Then the subtitle and the book stay visible and the title is only for screen readers", async () => {
      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );

      expect(
        await screen.findByText(
          "La foto se lee en tu dispositivo y no se guarda.",
        ),
      ).toBeVisible();
      expect(screen.getByText("1984")).toBeVisible();
      expect(
        screen.getByRole("heading", { name: "Escanea la cita" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the photo is captured", () => {
    it("Then it can be cropped or retaken before it is read", async () => {
      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Capturar" })).toBeEnabled(),
      );
      await user.click(screen.getByRole("button", { name: "Capturar" }));

      expect(
        await screen.findByRole("heading", { name: "Recorta el texto" }),
      ).toBeInTheDocument();
      expect(recognizeText).not.toHaveBeenCalled();

      await user.click(screen.getByRole("button", { name: "Repetir foto" }));

      expect(
        await screen.findByRole("button", { name: "Capturar" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the cropped photo is reduced for the reading", () => {
    it("Then the canvas handed to the OCR is the cropped zone within the size limit", async () => {
      recognizeText.mockResolvedValue("Texto");

      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Capturar" })).toBeEnabled(),
      );
      await user.click(screen.getByRole("button", { name: "Capturar" }));
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );
      await screen.findByLabelText("Cita");

      const canvas = recognizeText.mock.calls[0]?.[0] as HTMLCanvasElement;
      expect(canvas.width).toBe(1350);
      expect(canvas.height).toBe(1500);
    });
  });

  describe("When no text is found in the photo", () => {
    it("Then it goes back to the camera with a notice", async () => {
      recognizeText.mockResolvedValue("");

      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Capturar" })).toBeEnabled(),
      );
      await user.click(screen.getByRole("button", { name: "Capturar" }));
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );

      expect(
        await screen.findByText(/No hemos encontrado texto en la foto/),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: "Capturar" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the reading fails", () => {
    it("Then it offers to try again or write it by hand", async () => {
      recognizeText.mockRejectedValue(new Error("boom"));

      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Capturar" })).toBeEnabled(),
      );
      await user.click(screen.getByRole("button", { name: "Capturar" }));
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );

      expect(
        await screen.findByText(/No se pudo leer el texto/),
      ).toBeInTheDocument();
    });
  });

  describe("When the camera permission is denied", () => {
    it("Then it explains it and offers to write the quote by hand", async () => {
      getUserMedia.mockRejectedValue(new DOMException("", "NotAllowedError"));

      const { user } = renderRoutes(routes, ["/"]);
      await user.click(
        await screen.findByRole("button", { name: "Escanear con la cámara" }),
      );

      expect(
        await screen.findByText(/No pudimos acceder a la cámara/),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Escribir a mano" }));

      expect(await screen.findByLabelText("Cita")).toHaveValue("");
    });
  });
});

describe("Given the add quote dialog on a device without a camera", () => {
  const photo = () => new File(["x"], "page.jpg", { type: "image/jpeg" });

  beforeEach(() => {
    recognizeText.mockReset();
    fileToCanvas.mockReset();
    HTMLCanvasElement.prototype.getContext = vi
      .fn()
      .mockReturnValue({ drawImage: vi.fn() });
  });

  describe("When it opens", () => {
    it("Then it offers to upload a photo or write the quote, but not the camera", async () => {
      renderRoutes(routes, ["/"]);

      expect(
        await screen.findByRole("button", { name: "Escribir manualmente" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Subir una foto" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Escanear con la cámara" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user uploads a photo and it is read", () => {
    it("Then it is cropped, read and saved as ocr after reviewing it", async () => {
      let body: unknown;
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 2000;
      fileToCanvas.mockResolvedValue(canvas);
      recognizeText.mockResolvedValue("Muchos años después");
      server.use(
        http.post(`${baseUrl}/quotes`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ quote: {} }, { status: 201 });
        }),
      );

      const { user } = renderRoutes(routes, ["/"]);
      await screen.findByRole("button", { name: "Subir una foto" });
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());

      expect(
        await screen.findByRole("heading", { name: "Recorta el texto" }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Leer texto" }));
      expect(await screen.findByLabelText("Cita")).toHaveValue(
        "Muchos años después",
      );
      await user.click(screen.getByRole("button", { name: "Guardar cita" }));

      await waitFor(() =>
        expect(body).toEqual({
          ejemplarId: "ejemplar-1",
          text: "Muchos años después",
          origin: "ocr",
        }),
      );
    });
  });

  describe("When the user writes the first and the last page", () => {
    it("Then both pages are sent with the quote", async () => {
      let body: unknown;
      server.use(
        http.post(`${baseUrl}/quotes`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ quote: {} }, { status: 201 });
        }),
      );
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(
        await screen.findByRole("button", { name: "Escribir manualmente" }),
      );
      await user.type(screen.getByLabelText("Cita"), "Una cita larga");
      await user.type(screen.getByLabelText("Página (opcional)"), "35");
      await user.type(screen.getByLabelText("Hasta la página"), "36");
      await user.click(screen.getByRole("button", { name: "Guardar cita" }));

      await waitFor(() =>
        expect(body).toEqual({
          ejemplarId: "ejemplar-1",
          text: "Una cita larga",
          page: 35,
          pageEnd: 36,
          origin: "manual",
        }),
      );
    });
  });

  describe("When the quote continues on another page", () => {
    const readFirstPhoto = async (
      user: ReturnType<typeof renderRoutes>["user"],
    ) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 2000;
      fileToCanvas.mockResolvedValue(canvas);
      await screen.findByRole("button", { name: "Subir una foto" });
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );
      await screen.findByLabelText("Cita");
    };

    it("Then another photo is added after the text and what was typed is kept", async () => {
      let body: unknown;
      recognizeText
        .mockResolvedValueOnce("Muchos años después, frente al pelo-")
        .mockResolvedValueOnce("tón de fusilamiento");
      server.use(
        http.post(`${baseUrl}/quotes`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ quote: {} }, { status: 201 });
        }),
      );
      const { user } = renderRoutes(routes, ["/"]);

      await readFirstPhoto(user);
      await user.type(screen.getByLabelText("Página (opcional)"), "35");
      await user.click(
        screen.getByRole("button", {
          name: "Añadir otra foto",
        }),
      );

      expect(
        await screen.findByRole("heading", { name: "Sigue con la cita" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Escribir manualmente" }),
      ).not.toBeInTheDocument();
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );

      expect(await screen.findByLabelText("Cita")).toHaveValue(
        "Muchos años después, frente al pelotón de fusilamiento",
      );
      expect(screen.getByRole("status")).toHaveTextContent(
        "Hemos añadido el texto de la otra foto al final.",
      );
      expect(screen.getByLabelText("Página (opcional)")).toHaveValue("35");
      await user.click(screen.getByRole("button", { name: "Guardar cita" }));
      await waitFor(() =>
        expect(body).toEqual({
          ejemplarId: "ejemplar-1",
          text: "Muchos años después, frente al pelotón de fusilamiento",
          page: 35,
          origin: "ocr",
        }),
      );
    });

    it("Then going back from the options returns to the quote as it was", async () => {
      recognizeText.mockResolvedValueOnce("Primera parte");
      const { user } = renderRoutes(routes, ["/"]);

      await readFirstPhoto(user);
      await user.type(screen.getByLabelText("Cita"), " corregida");
      await user.click(
        screen.getByRole("button", {
          name: "Añadir otra foto",
        }),
      );
      await user.click(await screen.findByRole("button", { name: "Volver" }));

      expect(await screen.findByLabelText("Cita")).toHaveValue(
        "Primera parte corregida",
      );
    });

    it("Then the option is not offered when the text was typed by hand", async () => {
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(
        await screen.findByRole("button", { name: "Escribir manualmente" }),
      );

      expect(
        screen.queryByRole("button", { name: "Añadir otra foto" }),
      ).not.toBeInTheDocument();
    });

    it("Then the option is not offered when editing a quote", async () => {
      renderRoutes(
        [
          {
            path: "/",
            element: (
              <QuoteFormDialog
                quote={{
                  id: "q1",
                  text: "Una cita",
                  createdAt: "2026-10-22T10:00:00.000Z",
                }}
                onClose={() => undefined}
              />
            ),
          },
        ],
        ["/"],
      );

      await screen.findByLabelText("Cita");

      expect(
        screen.queryByRole("button", {
          name: "Añadir otra foto",
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user wants another photo while cropping", () => {
    it("Then it goes back to the options, not to the camera", async () => {
      fileToCanvas.mockResolvedValue(document.createElement("canvas"));

      const { user } = renderRoutes(routes, ["/"]);
      await screen.findByRole("button", { name: "Subir una foto" });
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());
      await user.click(
        await screen.findByRole("button", { name: "Elegir otra foto" }),
      );

      expect(
        await screen.findByRole("button", { name: "Subir una foto" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the chosen file cannot be opened", () => {
    it("Then it says so and keeps the options", async () => {
      fileToCanvas.mockRejectedValue(new Error("not an image"));

      const { user } = renderRoutes(routes, ["/"]);
      await screen.findByRole("button", { name: "Subir una foto" });
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());

      expect(
        await screen.findByText(/No pudimos abrir esa foto/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Escribir manualmente" }),
      ).toBeInTheDocument();
    });
  });

  describe("When no text is found in the uploaded photo", () => {
    it("Then it goes back to the options with a notice", async () => {
      fileToCanvas.mockResolvedValue(document.createElement("canvas"));
      recognizeText.mockResolvedValue("");

      const { user } = renderRoutes(routes, ["/"]);
      await screen.findByRole("button", { name: "Subir una foto" });
      await user.upload(screen.getByLabelText("Elegir una foto"), photo());
      await user.click(
        await screen.findByRole("button", { name: "Leer texto" }),
      );

      expect(
        await screen.findByText(/No hemos encontrado texto en la foto/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Subir una foto" }),
      ).toBeInTheDocument();
    });
  });
});
