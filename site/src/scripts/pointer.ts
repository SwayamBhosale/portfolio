import { canMove } from './motion';

/** Touch screens have no pointer to lean towards. */
const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Buttons lean a little towards the mouse. */
export function setUpLean(buttons: Iterable<HTMLElement>): void {
  if (!hasMouse) return;
  for (const button of buttons) {
    button.addEventListener('pointermove', (event) => {
      if (!canMove()) return;
      const { left, top, width, height } = button.getBoundingClientRect();
      const x = (event.clientX - left - width / 2) * 0.18;
      const y = (event.clientY - top - height / 2) * 0.28;
      button.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    button.addEventListener('pointerleave', () => {
      button.style.transform = '';
    });
  }
}

/** A small "Open" label follows the mouse over the project cards. */
export function setUpCardLabel(cards: HTMLElement, label: HTMLElement): void {
  if (!hasMouse) return;
  cards.addEventListener('pointermove', (event) => {
    const { left, top, width } = cards.getBoundingClientRect();
    const target = event.target instanceof Element ? event.target : null;
    const overLink = target?.closest('.card') && !target.closest('.plus');
    const x = Math.min(event.clientX - left + 14, width - 90);
    const y = event.clientY - top + 14;
    label.style.opacity = overLink && canMove() ? '1' : '0';
    label.style.transform = `translate(${x}px, ${y}px) rotate(-4deg)`;
  });
  cards.addEventListener('pointerleave', () => {
    label.style.opacity = '0';
  });
}
