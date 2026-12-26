/** Does one frame of work. Returns true while it needs another frame. */
export type FrameTask = (now: number) => boolean;

const tasks = new Set<FrameTask>();
const scrollTasks = new Set<FrameTask>();
let frame = 0;

/**
 * The only animation loop on the page. It sleeps when no task needs another frame, and the
 * browser does not run it while the tab is hidden.
 */
function run(now: number): void {
  frame = 0;
  for (const task of [...tasks]) {
    if (!task(now)) tasks.delete(task);
  }
  if (tasks.size > 0) wake();
}

function wake(): void {
  frame ||= requestAnimationFrame(run);
}

/** Runs the task on the next frame, and on each frame after it until it returns false. */
export function runTask(task: FrameTask): void {
  tasks.add(task);
  wake();
}

function runScrollTasks(): void {
  for (const task of scrollTasks) tasks.add(task);
  wake();
}

/** Runs the task now and after every scroll or resize, at most once per frame. */
export function runOnScroll(task: FrameTask): void {
  if (scrollTasks.size === 0) {
    document.addEventListener('scroll', runScrollTasks, { passive: true });
    window.addEventListener('resize', runScrollTasks);
  }
  scrollTasks.add(task);
  runTask(task);
}
