import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { HikoSignin } from "../src/ui/HikoSignin.jsx";

const mockLogin = jest.fn();
let mockState;

jest.mock("../src/ui/useHikoAuth.js", () => ({
  useHikoAuth: () => mockState,
}));

beforeEach(() => {
  mockLogin.mockReset();
  mockState = {
    auth: { loadConfig: jest.fn(async () => ({ providers: ["facebook", "google"] })) },
    isLoggedIn: false,
    customer: null,
    login: mockLogin,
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
