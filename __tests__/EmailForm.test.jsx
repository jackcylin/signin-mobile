import { render, screen, fireEvent } from "@testing-library/react-native";
import { EmailForm } from "../src/ui/EmailForm.jsx";

it("keeps submit disabled until a valid email, then submits the trimmed value", () => {
  const onSubmit = jest.fn();
  render(<EmailForm onSubmit={onSubmit} />);

  // Empty → disabled, press is a no-op.
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(onSubmit).not.toHaveBeenCalled();

  // Invalid → still disabled.
  fireEvent.changeText(screen.getByTestId("hiko-email-input"), "nope");
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(onSubmit).not.toHaveBeenCalled();

  // Valid → submits trimmed.
  fireEvent.changeText(screen.getByTestId("hiko-email-input"), "  a@b.com ");
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(onSubmit).toHaveBeenCalledWith("a@b.com");
});
