import { runOnScroll, runTask, type FrameTask } from './frame-loop';
import { canMove, onMotionSettingChange } from './motion';

/** The part of the remaining distance that the packet travels in one frame. */
const follow = 0.16;

/**
 * The packet on the wire at the right edge. It follows the scroll position, and each section's
 * knot lights up when the packet has passed it.
 */
export function setUpPageWire(wire: HTMLElement): void {
  const packet = wire.querySelector<HTMLElement>('.wire-packet');
  const fill = wire.querySelector<HTMLElement>('.wire-fill');
  if (!packet || !fill) return;

  const knots = [...document.querySelectorAll<HTMLElement>('.knot')];
  let position: number | undefined;

  const update: FrameTask = () => {
    // The wire is not displayed on tablets and phones, so there is nothing to do.
    if (wire.offsetParent === null) return false;

    const { top, height } = wire.getBoundingClientRect();
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    const target = progress * height;

    const previous = position ?? target;
    let next = previous + (target - previous) * (canMove() ? follow : 1);
    const arrived = Math.abs(target - next) < 0.5;
    if (arrived) next = target;
    position = next;

    // Every place is read before anything is written, so the browser lays the page out once.
    const passed = knots.map((knot) => next >= knot.getBoundingClientRect().top - top - 10);

    packet.style.transform = `translateY(${next.toFixed(1)}px)`;
    // At the end the packet drops into the postbox, so it leaves the wire.
    packet.style.opacity = progress > 0 && progress < 0.985 ? '1' : '0';
    fill.style.transform = `scaleY(${(next / height).toFixed(4)})`;
    knots.forEach((knot, index) => {
      knot.classList.toggle('lit', progress > 0 && passed[index]);
    });
    return !arrived;
  };

  runOnScroll(update);
  onMotionSettingChange(() => {
    runTask(update);
  });
}
