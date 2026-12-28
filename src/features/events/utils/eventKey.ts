interface KeyedEvent {
  id: number;
  key: string;
}

const comparable = (key: string) => key.trim().toLowerCase();

export const slugifyKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Same rule as the API: case and outer spaces do not make a key different. */
export const isKeyTaken = (
  events: KeyedEvent[],
  key: string,
  ownId?: number,
) => {
  const wanted = comparable(key);
  return (
    wanted !== "" &&
    events.some(
      (event) => event.id !== ownId && comparable(event.key) === wanted,
    )
  );
};

/** Returns `base`, or `base-2`, `base-3`… when another event already uses it. */
export const suggestKey = (
  events: KeyedEvent[],
  base: string,
  ownId?: number,
) => {
  let key = base;
  for (let n = 2; isKeyTaken(events, key, ownId); n += 1) key = `${base}-${n}`;
  return key;
};
