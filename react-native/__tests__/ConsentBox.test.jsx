import { render, screen, fireEvent } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";
import { ConsentBox } from "../src/ui/ConsentBox.jsx";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(() => Promise.resolve()) }));

beforeEach(() => WebBrowser.openBrowserAsync.mockClear());

it("toggles on press and shows the error only when passed", () => {
  const onToggle = jest.fn();
  const { rerender } = render(
    <ConsentBox checked={false} onToggle={onToggle} error={false} shop="s.myshopify.com" />,
  );
  expect(screen.queryByTestId("hiko-consent-error")).toBeNull();
  fireEvent.press(screen.getByTestId("hiko-consent"));
  expect(onToggle).toHaveBeenCalledWith(true);

  rerender(
    <ConsentBox checked={false} onToggle={onToggle} error={true} shop="s.myshopify.com" />,
  );
  expect(screen.getByTestId("hiko-consent-error")).toBeTruthy();
});

it("opens the shop's policy pages from the links", () => {
  render(
    <ConsentBox checked={true} onToggle={jest.fn()} error={false} shop="s.myshopify.com" />,
  );
  fireEvent.press(screen.getByText("Terms of Service"));
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
    "https://s.myshopify.com/policies/terms-of-service",
  );
  fireEvent.press(screen.getByText("Privacy Policy"));
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
    "https://s.myshopify.com/policies/privacy-policy",
  );
});
