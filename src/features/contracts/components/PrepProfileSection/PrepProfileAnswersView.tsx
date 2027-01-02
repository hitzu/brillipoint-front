import React from "react";
import {
  PREP_PROFILE_QUESTIONS,
  PrepProfileQuestionDefinition,
} from "../../../booking/components/questions";
import {
  TATTOO_CATALOG_QUESTION_ID,
  TATTOO_DESIGNS_QUESTION_ID,
} from "../../../booking/utils/tattooDesigns";
import { PrepProfileAnswers } from "../../../../interfaces";
import { AssetThumbnails, isAssetLike, isPlainObject } from "./AssetThumbnails";

type Props = {
  answers: PrepProfileAnswers;
};

function Value({
  value,
  question,
  label,
}: {
  value: unknown;
  question?: PrepProfileQuestionDefinition;
  label: string;
}): React.ReactElement {
  if (typeof value === "boolean") return <span>{value ? "Sí" : "No"}</span>;
  if (typeof value === "string" || typeof value === "number") {
    const option = question?.options?.find((o) => o.value === value);
    return <span>{option?.label ?? String(value)}</span>;
  }
  if (isAssetLike(value)) return <AssetThumbnails assets={[value]} alt={label} />;
  if (Array.isArray(value)) {
    if (value.length > 0 && value.every(isAssetLike)) {
      return <AssetThumbnails assets={value} alt={label} />;
    }
    return <span>{value.map(String).join(", ")}</span>;
  }
  if (isPlainObject(value)) {
    return (
      <ul className="list-unstyled mb-0">
        {Object.entries(value).map(([key, inner]) => (
          <li key={key}>
            <small className="text-muted">{key}: </small>
            <Value value={inner} label={`${label} ${key}`} />
          </li>
        ))}
      </ul>
    );
  }
  return <span>—</span>;
}

export function PrepProfileAnswersView({ answers }: Props) {
  const answered = PREP_PROFILE_QUESTIONS.filter(
    (q) => q.id in answers && answers[q.id] != null,
  );
  const knownIds = new Set(PREP_PROFILE_QUESTIONS.map((q) => q.id));
  // The tattoos have their own card.
  const unknownKeys = Object.keys(answers).filter(
    (key) =>
      !knownIds.has(key) &&
      key !== TATTOO_DESIGNS_QUESTION_ID &&
      key !== TATTOO_CATALOG_QUESTION_ID &&
      answers[key] != null,
  );

  if (answered.length === 0 && unknownKeys.length === 0) {
    return <p className="mb-0">Sin respuestas todavía.</p>;
  }

  return (
    <div style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
      {answered.map((question) => (
        <div key={question.id}>
          <div className="fw-bold">{question.label ?? question.id}</div>
          <Value
            value={answers[question.id]}
            question={question}
            label={question.label ?? question.id}
          />
        </div>
      ))}

      {unknownKeys.map((key) => (
        <div key={key}>
          <div className="fw-bold">{key}</div>
          <Value value={answers[key]} label={key} />
        </div>
      ))}
    </div>
  );
}
