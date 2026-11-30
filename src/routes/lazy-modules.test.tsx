// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { expect, it, vi } from "vitest";

import { split } from "./lazy-modules";

const Hello = ({ name }: { name: string }) => <p>Hello {name}</p>;

it("renders a preloaded module in the first commit, without a fallback", async () => {
  const error = vi.spyOn(console, "error");
  const Split = split(async () => ({ default: Hello }));
  await Split.load();
  act(() => {
    render(
      <Suspense fallback={<p>Loading</p>}>
        <Split.Component name="Ada" />
      </Suspense>,
    );
  });
  expect(screen.getByText("Hello Ada")).toBeTruthy();
  expect(screen.queryByText("Loading")).toBeNull();
  expect(error).not.toHaveBeenCalled();
});

it("suspends while the module downloads and retries after a failure", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const importer = vi
    .fn<() => Promise<{ default: typeof Hello }>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ default: Hello });
  const Split = split(importer);
  await expect(Split.load()).rejects.toThrow("offline");
  await act(async () => {
    render(
      <Suspense fallback={<p>Loading</p>}>
        <Split.Component name="Grace" />
      </Suspense>,
    );
  });
  expect(await screen.findByText("Hello Grace")).toBeTruthy();
  expect(importer).toHaveBeenCalledTimes(2);
  expect(error.mock.calls.filter(([message]) => String(message).includes("use()"))).toEqual([]);
});
