import {
  TATTOO_CATALOG_MAX,
  TATTOO_CATALOG_QUESTION_ID,
  TATTOO_DESIGNS_QUESTION_ID,
  TATTOO_UPLOADS_MAX,
  TattooCatalogChoice,
} from "../../../booking/utils/tattooDesigns";
import { PrepProfileAnswers } from "../../../../interfaces";
import { AssetThumbnails, isAssetLike, isPlainObject } from "./AssetThumbnails";

const isCatalogChoice = (v: unknown): v is TattooCatalogChoice =>
  isPlainObject(v) &&
  typeof v.carouselId === "number" &&
  typeof v.title === "string" &&
  typeof v.imageUrl === "string";

const savedTattoos = (answers: PrepProfileAnswers) => {
  const tattooDesigns = Array.isArray(answers[TATTOO_DESIGNS_QUESTION_ID])
    ? (answers[TATTOO_DESIGNS_QUESTION_ID] as unknown[]).filter(isAssetLike)
    : [];

  const catalogChoices = Array.isArray(answers[TATTOO_CATALOG_QUESTION_ID])
    ? (answers[TATTOO_CATALOG_QUESTION_ID] as unknown[]).filter(isCatalogChoice)
    : [];
  return { tattooDesigns, catalogChoices };
};

export const hasSavedTattoos = (answers: PrepProfileAnswers): boolean => {
  const { tattooDesigns, catalogChoices } = savedTattoos(answers);
  return tattooDesigns.length + catalogChoices.length > 0;
};

function CatalogChoices({ choices }: { choices: TattooCatalogChoice[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {choices.map((choice) => (
        <div
          key={choice.carouselId}
          style={{ display: "grid", gap: 4, width: 96, textAlign: "center" }}
        >
          <a
            href={choice.imageUrl}
            target="_blank"
            rel="noreferrer"
            title="Abrir imagen"
          >
            <img
              src={choice.imageUrl}
              alt={choice.title}
              style={{
                width: 96,
                height: 96,
                objectFit: "cover",
                borderRadius: 8,
                border: "1px solid #dee2e6",
              }}
            />
          </a>
          <small>{choice.title}</small>
        </div>
      ))}
    </div>
  );
}

export function TattoosView({ answers }: { answers: PrepProfileAnswers }) {
  const { tattooDesigns, catalogChoices } = savedTattoos(answers);

  if (!hasSavedTattoos(answers)) {
    return <p className="mb-0">El cliente todavía no elige sus tatuajes.</p>;
  }

  return (
    <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
      {tattooDesigns.length > 0 ? (
        // A div, not a <section>: the admin template adds global padding to <section>.
        <div role="region" aria-labelledby="tattoo-designs-title">
          <h6 id="tattoo-designs-title">Diseños de tatuajes</h6>
          <small className="text-muted d-block mb-2">
            {`${tattooDesigns.length} de ${TATTOO_UPLOADS_MAX} fotos y diseños`}
          </small>
          <AssetThumbnails assets={tattooDesigns} alt="Diseño" />
        </div>
      ) : null}

      {catalogChoices.length > 0 ? (
        <div role="region" aria-labelledby="tattoo-catalog-title">
          <h6 id="tattoo-catalog-title">Diseños elegidos del catálogo</h6>
          <small className="text-muted d-block mb-2">
            {`${catalogChoices.length} de ${TATTOO_CATALOG_MAX} elegidos`}
          </small>
          <CatalogChoices choices={catalogChoices} />
        </div>
      ) : null}
    </div>
  );
}
