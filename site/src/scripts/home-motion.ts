import { runOnScroll } from './frame-loop';
import { canMove, easing, enter } from './motion';
import { onFirstEntry, watch } from './on-screen';

/** Everything with data-enter plays its entrance once, when it first comes on screen. */
export function setUpEntrances(root: ParentNode): void {
  for (const element of root.querySelectorAll<HTMLElement>('[data-enter]')) {
    onFirstEntry(element, () => {
      enter(element);
    });
  }
}

const hasNoMouse = window.matchMedia('(hover: none)');

/**
 * Marks scenes that are off screen, and the styles pause their animations. A scene that plays on
 * hover is also marked as seen where there is no mouse, so that it plays there too.
 */
export function setUpScenes(root: ParentNode): void {
  for (const scene of root.querySelectorAll<HTMLElement>('[data-scene]')) {
    watch(scene, (visible) => {
      scene.toggleAttribute('data-off-screen', !visible);
      if (visible && hasNoMouse.matches) scene.toggleAttribute('data-seen', true);
    });
  }
}

/** The kingfisher walks along the trail as the section scrolls by. Only the desktop has a trail. */
export function setUpWalker(walker: SVGGElement, trail: HTMLElement): void {
  runOnScroll(() => {
    if (!canMove()) {
      walker.style.transform = '';
      return false;
    }
    const { top, height } = trail.getBoundingClientRect();
    const progress = (window.innerHeight - top) / (window.innerHeight + height);
    if (progress < 0 || progress > 1) return false;

    const step = progress * 26;
    const x = (progress - 0.5) * 80;
    const y = (0.5 - progress) * 14 - Math.abs(Math.sin(step)) * 9;
    walker.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(Math.sin(step) * 2.2).toFixed(2)}deg)`;
    return false;
  });
}

/** At the end of the page the packet drops in, the flag goes up and the kingfisher hops. */
function deliver(postbox: Element): void {
  const packet = postbox.querySelector('.postbox-packet');
  const flag = postbox.querySelector('.postbox-flag');
  const bird = postbox.querySelector('.kingfisher');
  const wing = postbox.querySelector('.kingfisher-wing');

  packet?.animate(
    [
      { transform: 'translate(345px, 150px)' },
      { transform: 'translate(250px, 170px)', offset: 0.5 },
      { transform: 'translate(192px, 222px)' },
    ],
    { duration: 900, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' },
  );
  flag?.animate(
    [{ transform: 'rotate(96deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'none' }],
    { duration: 700, delay: 750, easing: easing.spring, fill: 'backwards' },
  );
  bird?.animate(
    [
      { transform: 'none' },
      { transform: 'translateY(-34px) rotate(-5deg)' },
      { transform: 'none' },
    ],
    { duration: 620, delay: 900, easing: 'ease-in-out' },
  );
  wing?.animate([{ transform: 'none' }, { transform: 'rotate(-80deg)' }, { transform: 'none' }], {
    duration: 200,
    delay: 900,
    iterations: 3,
  });
}

export function setUpDelivery(postbox: Element): void {
  let delivered = false;
  runOnScroll(() => {
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? window.scrollY / distance : 0;
    if (progress > 0.97 && !delivered) {
      delivered = true;
      if (canMove()) deliver(postbox);
    }
    // Far enough away that the visitor can see it again on the way back.
    if (progress < 0.8) delivered = false;
    return false;
  });
}
