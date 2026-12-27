/** Moves the edge between the two pictures. The range input handles mouse, touch and keyboard. */
export function setUpCompare(frame: HTMLElement): void {
  const range = frame.querySelector('input');
  if (!range) return;

  const update = () => {
    const before = range.valueAsNumber;
    frame.style.setProperty('--cut', `${before}%`);
    range.setAttribute('aria-valuetext', `${before}% before, ${100 - before}% after`);
  };
  range.addEventListener('input', update);
  // The browser can restore an earlier position when the visitor comes back.
  update();
}
