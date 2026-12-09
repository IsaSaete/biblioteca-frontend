import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CardField from "./CardField";

describe("Given a card field with a pencil", () => {
  describe("When the user presses the pencil", () => {
    it("Then the cursor goes to the end of the field's text", async () => {
      const typist = userEvent.setup();
      render(<CardField label="Nombre" showEditIcon defaultValue="Isa" />);
      const input = screen.getByRole("textbox", { name: "Nombre" });

      await typist.click(screen.getByRole("button", { name: "Editar nombre" }));

      expect(input).toHaveFocus();
      expect(input).toHaveProperty("selectionStart", 3);
    });
  });
});

describe("Given a card field without a pencil", () => {
  describe("When it is rendered", () => {
    it("Then there is no edit button", () => {
      render(<CardField label="Nombre" />);

      expect(
        screen.queryByRole("button", { name: "Editar nombre" }),
      ).not.toBeInTheDocument();
    });
  });
});

describe("Given a card field with an error", () => {
  describe("When it is rendered", () => {
    it("Then the message is tied to the field", () => {
      render(<CardField label="Email nuevo" error="Email no válido" />);

      expect(
        screen.getByRole("textbox", { name: "Email nuevo" }),
      ).toHaveAccessibleDescription("Email no válido");
    });
  });
});

describe("Given a password card field", () => {
  describe("When the user presses Show", () => {
    it("Then the password becomes visible and the button says Hide", async () => {
      const typist = userEvent.setup();
      render(
        <CardField
          label="Tu contraseña"
          type="password"
          defaultValue="secreto"
        />,
      );

      await typist.click(
        screen.getByRole("button", { name: "Mostrar contraseña" }),
      );

      expect(screen.getByLabelText("Tu contraseña")).toHaveAttribute(
        "type",
        "text",
      );
      expect(
        screen.getByRole("button", { name: "Ocultar contraseña" }),
      ).toHaveAttribute("aria-pressed", "true");
    });
  });
});
