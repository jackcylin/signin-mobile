import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { HikoSignin } from "../src/ui/HikoSignin.jsx";

const mockLogin = jest.fn();
const mockLoginWithEmail = jest.fn();
const mockLoginWithWhatsapp = jest.fn();
let mockState;

jest.mock("../src/ui/useHikoAuth.js", () => ({
  useHikoAuth: () => mockState,
}));

beforeEach(() => {
  mockLogin.mockReset();
  mockLoginWithEmail.mockReset();
  mockLoginWithWhatsapp.mockReset();
  mockState = {
    auth: { loadConfig: jest.fn(async () => ({ providers: ["facebook", "google"] })) },
    isLoggedIn: false,
    customer: null,
    login: mockLogin,
    loginWithEmail: mockLoginWithEmail,
    loginWithWhatsapp: mockLoginWithWhatsapp,
    logout: jest.fn(),
  };
});

it("renders a button per configured provider and logs in on press", async () => {
  render(<HikoSignin shop="mystore.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  expect(screen.getByTestId("hiko-provider-google")).toBeTruthy();
  fireEvent.press(screen.getByTestId("hiko-provider-facebook"));
  expect(mockLogin).toHaveBeenCalledWith("facebook");
});

it("applies the server-configured styles to the buttons", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: ["facebook"],
    styles: { theme: "dark" },
  }));
  render(<HikoSignin shop="mystore.myshopify.com" appRedirect="hikodemo://callback" />);
  const btn = await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  expect(btn.props.style.backgroundColor).toBe("#1a1a1a");
});

it("blocks login until the consent gate is ticked, then allows it", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: ["facebook"],
    consent: { enabled: true, defaultChecked: false },
  }));
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  const btn = await waitFor(() => screen.getByTestId("hiko-provider-facebook"));

  // Unticked → press is blocked and the error shows.
  fireEvent.press(btn);
  expect(mockLogin).not.toHaveBeenCalled();
  expect(screen.getByTestId("hiko-consent-error")).toBeTruthy();

  // Tick the box → error clears and login goes through.
  fireEvent.press(screen.getByTestId("hiko-consent"));
  expect(screen.queryByTestId("hiko-consent-error")).toBeNull();
  fireEvent.press(btn);
  expect(mockLogin).toHaveBeenCalledWith("facebook");
});

it("pre-ticks the consent box per defaultChecked (login not blocked)", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: ["facebook"],
    consent: { enabled: true, defaultChecked: true },
  }));
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  const btn = await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  fireEvent.press(btn);
  expect(mockLogin).toHaveBeenCalledWith("facebook");
});

it("renders the email form by default and submits via loginWithEmail", async () => {
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  // No passwordless in config → otp defaults on → email form shows.
  fireEvent.changeText(screen.getByTestId("hiko-email-input"), "a@b.com");
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(mockLoginWithEmail).toHaveBeenCalledWith("a@b.com");
});

it("hides the email form when otp is disabled", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: ["facebook"],
    passwordless: { otp: false },
  }));
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  expect(screen.queryByTestId("hiko-email-input")).toBeNull();
});

it("shows a WhatsApp button when enabled and routes to loginWithWhatsapp", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: ["facebook"],
    passwordless: { otp: false, whatsapp: true },
  }));
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  const wa = await waitFor(() => screen.getByTestId("hiko-provider-whatsapp"));
  fireEvent.press(wa);
  expect(mockLoginWithWhatsapp).toHaveBeenCalled();
});

it("the consent gate also blocks email and WhatsApp", async () => {
  mockState.auth.loadConfig = jest.fn(async () => ({
    providers: [],
    passwordless: { otp: true, whatsapp: true },
    consent: { enabled: true, defaultChecked: false },
  }));
  render(<HikoSignin shop="s.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-email-input"));

  fireEvent.changeText(screen.getByTestId("hiko-email-input"), "a@b.com");
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(mockLoginWithEmail).not.toHaveBeenCalled();
  expect(screen.getByTestId("hiko-consent-error")).toBeTruthy();

  fireEvent.press(screen.getByTestId("hiko-provider-whatsapp"));
  expect(mockLoginWithWhatsapp).not.toHaveBeenCalled();

  // Tick consent → both go through.
  fireEvent.press(screen.getByTestId("hiko-consent"));
  fireEvent.press(screen.getByTestId("hiko-email-submit"));
  expect(mockLoginWithEmail).toHaveBeenCalledWith("a@b.com");
});

it("shows an error state when config fails", async () => {
  mockState.auth.loadConfig = jest.fn(async () => { throw new Error("config_unavailable"); });
  render(<HikoSignin shop="mystore.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-error"));
});

it("fires onLogin with the customer and shows the signed-in state", async () => {
  const onLogin = jest.fn();
  mockState.isLoggedIn = true;
  mockState.customer = { firstName: "Ada" };
  render(
    <HikoSignin
      shop="mystore.myshopify.com"
      appRedirect="hikodemo://callback"
      onLogin={onLogin}
    />,
  );
  await waitFor(() => screen.getByTestId("hiko-signed-in"));
  expect(screen.getByTestId("hiko-logout")).toBeTruthy();
  expect(onLogin).toHaveBeenCalledWith({ firstName: "Ada" });
});

it("fires onLogout when transitioning from signed-in to signed-out", async () => {
  const onLogout = jest.fn();
  mockState.isLoggedIn = true;
  mockState.customer = { firstName: "Ada" };
  const { rerender } = render(
    <HikoSignin
      shop="mystore.myshopify.com"
      appRedirect="hikodemo://callback"
      onLogout={onLogout}
    />,
  );
  await waitFor(() => screen.getByTestId("hiko-signed-in"));
  // Simulate the hook reporting a logout on the next render.
  mockState.isLoggedIn = false;
  mockState.customer = null;
  rerender(
    <HikoSignin
      shop="mystore.myshopify.com"
      appRedirect="hikodemo://callback"
      onLogout={onLogout}
    />,
  );
  await waitFor(() => expect(onLogout).toHaveBeenCalledTimes(1));
});
