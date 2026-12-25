interface Props {
  content: string;
  example: string | null;
  summary: string | null;
}

export const RuleTexts = ({ content, example, summary }: Props) => (
  <>
    <div>{content}</div>
    {example && (
      <div className="text-muted">
        <strong>Ejemplo:</strong> {example}
      </div>
    )}
    {summary && (
      <div className="text-muted">
        <strong>En pocas palabras:</strong> {summary}
      </div>
    )}
  </>
);
