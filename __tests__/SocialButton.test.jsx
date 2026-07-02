import { render, screen, fireEvent } from "@testing-library/react-native";
import { SocialButton } from "../src/ui/SocialButton.jsx";

it("renders label + icon and fires onPress with the provider name", () => {
  const onPress = jest.fn();
  render(<SocialButton name="facebook" styles={undefined} onPress={onPress} />);
  expect(screen.getByText("Continue with Facebook")).toBeTruthy();
  expect(screen.getByTestId("hiko-icon-facebook")).toBeTruthy();
  fireEvent.press(screen.getByTestId("hiko-provider-facebook"));
  expect(onPress).toHaveBeenCalledWith("facebook");
});

it("hides the icon in the text format", () => {
  render(
    <SocialButton name="facebook" styles={{ format: "text" }} onPress={jest.fn()} />,
  );
  expect(screen.getByText("Continue with Facebook")).toBeTruthy();
  expect(screen.queryByTestId("hiko-icon-facebook")).toBeNull();
});

it("hides the label in the icon-only format", () => {
  render(
    <SocialButton name="facebook" styles={{ format: "icon" }} onPress={jest.fn()} />,
  );
  expect(screen.queryByText("Continue with Facebook")).toBeNull();
  expect(screen.getByTestId("hiko-icon-facebook")).toBeTruthy();
});

it("falls back to a label for an unknown provider in icon-only", () => {
  render(
    <SocialButton name="madeup" styles={{ format: "icon" }} onPress={jest.fn()} />,
  );
  expect(screen.getByText("Continue with madeup")).toBeTruthy();
  expect(screen.queryByTestId("hiko-icon-madeup")).toBeNull();
});
