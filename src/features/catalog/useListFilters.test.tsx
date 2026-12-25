// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useListFilters } from "./useListFilters";

const initial = { search: "", categoryId: "" };
const mount = (key = "rules") => renderHook(() => useListFilters(key, initial));

describe("useListFilters", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("restores the filters of the same list when it is opened again", () => {
    const first = mount();
    act(() => first.result.current[1]({ search: "barra", categoryId: "2" }));
    first.unmount();

    expect(mount().result.current[0]).toEqual({ search: "barra", categoryId: "2" });
    expect(mount("groups").result.current[0]).toEqual(initial);
  });

  it("ignores stored text that cannot be read", () => {
    sessionStorage.setItem("list-filters:rules", "{");
    expect(mount().result.current[0]).toEqual(initial);
  });

  it("still filters when the browser blocks storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { result } = mount();
    act(() => result.current[1]({ ...initial, search: "barra" }));
    expect(result.current[0].search).toBe("barra");
  });
});
