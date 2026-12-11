/** Keep complete words inside the heading, retaining its CSS size when it fits. */
export const fitEventHeading = (heading: HTMLElement) => {
  heading.style.removeProperty("font-size");
  if (!heading.clientWidth || heading.scrollWidth <= heading.clientWidth)
    return;

  const preferredSize = parseFloat(getComputedStyle(heading).fontSize);
  const rootSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize
  );
  let lower = 0;
  let upper = preferredSize;

  // A bounded search uses the rendered font, including custom event fonts.
  for (let step = 0; step < 10; step += 1) {
    const size = (lower + upper) / 2;
    heading.style.fontSize = `${size / rootSize}rem`;
    if (heading.scrollWidth > heading.clientWidth) upper = size;
    else lower = size;
  }
  heading.style.fontSize = `${lower / rootSize}rem`;
};
