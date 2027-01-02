// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { Fade } from "react-bootstrap";
import { expect, it, vi } from "vitest";

it("finishes transitions at once so no timer outlives the test", () => {
  const onEntered = vi.fn();
  const onExited = vi.fn();
  const fade = (show: boolean) => (
    <Fade in={show} onEntered={onEntered} onExited={onExited}>
      <div />
    </Fade>
  );

  const { rerender } = render(fade(false));
  rerender(fade(true));
  expect(onEntered).toHaveBeenCalledOnce();

  rerender(fade(false));
  expect(onExited).toHaveBeenCalledOnce();
});
