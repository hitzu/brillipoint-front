// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckList } from "./CheckList";

const options = [
  { id: 1, label: "Uno" },
  { id: 2, label: "Dos" },
];

describe("CheckList", () => {
  it("renders ungrouped options in one fieldset as before", () => {
    const onChange = vi.fn();
    render(<CheckList id="x" legend="Reglas" options={options} selected={[1]} onChange={onChange} />);

    expect(screen.getAllByRole("group")).toHaveLength(1);
    expect((screen.getByLabelText("Uno") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText("Dos"));
    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });

  it("renders options under a labelled group and keeps selections hidden from view", () => {
    const onChange = vi.fn();
    render(
      <CheckList
        id="x"
        legend="Reglas"
        options={options}
        sections={[{ key: "a", label: "Seguridad", options: [options[1]] }]}
        selected={[1]}
        onChange={onChange}
      />
    );

    const section = screen.getByRole("group", { name: "Seguridad" });
    expect(within(section).getByLabelText("Dos")).toBeTruthy();
    expect(screen.queryByLabelText("Uno")).toBeNull();
    fireEvent.click(screen.getByLabelText("Dos"));
    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });
});
