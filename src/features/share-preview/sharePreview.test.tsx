import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { HeadManagerContext } from "next/dist/shared/lib/head-manager-context.shared-runtime";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/router", () => ({
  useRouter: () => ({ query: {}, asPath: "", isReady: false }),
}));
// Vitest imports images as plain paths, without the size next/image requires.
vi.mock("next/image", () => ({ default: () => null }));

import FiestaRoute from "../../pages/fiesta/[eventToken]";
import InspirationIndexRoute from "../../pages/inspiracion/index";
import InspirationTokenRoute from "../../pages/inspiracion/[token]";
import InspirationRoute from "../../pages/inspiration";
import MisFotosRoute from "../../pages/mis-fotos/[sessionToken]";
import ReservaRoute from "../../pages/reserva/[token]";
import StoryRoute from "../../pages/story";

const SITE = "https://www.brillipoint.com";

/** The tags a crawler receives: server render, no effects, no data. */
const renderHead = (page: ReactElement) => {
  let head: ReactElement[] = [];
  renderToString(
    <HeadManagerContext.Provider
      value={{
        updateHead: (state: ReactElement[]) => {
          head = state;
        },
        mountedInstances: new Set(),
      }}
    >
      {page}
    </HeadManagerContext.Provider>,
  );
  return head;
};

const contentsOf = (head: ReactElement[], name: string) =>
  head
    .filter(({ props }) => props.property === name || props.name === name)
    .map(({ props }) => props.content);

const inspiration = ["Ideas para tu foto", "Elige una pose antes de pasar al photobooth.", "inspiracion"];

describe("link preview of the public pages", () => {
  it.each([
    ["/reserva/[token]", <ReservaRoute />, "Tu evento con Brillipoint", "Aquí puedes ver el estado y los detalles de tu evento.", "reserva"],
    ["/fiesta/[eventToken]", <FiestaRoute />, "La galería de tu evento", "¿Listo para la magia? Entra y revive la fiesta.", "fiesta"],
    ["/mis-fotos/[sessionToken]", <MisFotosRoute />, "Tus fotos están aquí", "Míralas, descárgalas y compártelas.", "mis-fotos"],
    ["/inspiracion", <InspirationIndexRoute />, ...inspiration],
    ["/inspiracion/[token]", <InspirationTokenRoute />, ...inspiration],
    ["/inspiration", <InspirationRoute />, ...inspiration],
    ["/story", <StoryRoute />, "Brillipoint — Story", "How a photobooth became a product: the build log behind Brillipoint.", "story"],
  ] as [string, ReactElement, string, string, string][])(
    "%s serves its card before any data loads",
    (_route, page, title, description, image) => {
      const head = renderHead(page);
      const imageUrl = `${SITE}/share/${image}.jpg`;

      expect(contentsOf(head, "description")).toEqual([description]);
      expect(contentsOf(head, "og:type")).toEqual(["website"]);
      expect(contentsOf(head, "og:site_name")).toEqual(["Brillipoint"]);
      expect(contentsOf(head, "og:title")).toEqual([title]);
      expect(contentsOf(head, "og:description")).toEqual([description]);
      expect(contentsOf(head, "og:image")).toEqual([imageUrl]);
      expect(contentsOf(head, "og:image:width")).toEqual(["1200"]);
      expect(contentsOf(head, "og:image:height")).toEqual(["630"]);
      expect(contentsOf(head, "twitter:card")).toEqual(["summary_large_image"]);
      // og:url would publish the token of the link.
      expect(contentsOf(head, "og:url")).toEqual([]);
      expect(existsSync(resolve(__dirname, `../../../public/share/${image}.jpg`))).toBe(true);
    },
  );
});
