export type AssetLike = { path: string; mime: string; url?: string };

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const isAssetLike = (v: unknown): v is AssetLike =>
  isPlainObject(v) && typeof v.path === "string" && typeof v.mime === "string";

const isImage = (asset: AssetLike): boolean =>
  asset.mime.toLowerCase().startsWith("image/");

export function AssetThumbnails({ assets, alt }: { assets: AssetLike[]; alt: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {assets.map((asset, index) =>
        asset.url && isImage(asset) ? (
          <a
            key={asset.path}
            href={asset.url}
            target="_blank"
            rel="noreferrer"
            title="Abrir imagen"
          >
            <img
              src={asset.url}
              alt={`${alt} ${index + 1}`}
              style={{
                width: 96,
                height: 96,
                objectFit: "cover",
                borderRadius: 8,
                border: "1px solid #dee2e6",
              }}
            />
          </a>
        ) : (
          <a key={asset.path} href={asset.url} target="_blank" rel="noreferrer">
            {asset.path.split("/").pop()}
          </a>
        ),
      )}
    </div>
  );
}
