import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createReactTestRoot } from '../test/reactTestRoot';
import { useDelayedBoolean } from './useDelayedBoolean';

function Probe({ active, delayMs = 250 }: { active: boolean; delayMs?: number }) {
  const shown = useDelayedBoolean(active, delayMs);
  return <output>{String(shown)}</output>;
}

describe('useDelayedBoolean', () => {
  let view: ReturnType<typeof createReactTestRoot>;

  beforeEach(() => {
    vi.useFakeTimers();
    view = createReactTestRoot();
  });

  afterEach(async () => {
    await view.unmount();
    vi.useRealTimers();
  });

  it('suppresses short transient true pulses and reveals sustained ones', async () => {
    await view.render(<Probe active={true} delayMs={250} />);
    expect(view.container.querySelector('output')?.textContent).toBe('false');

    await act(async () => {
      vi.advanceTimersByTime(120);
    });
    expect(view.container.querySelector('output')?.textContent).toBe('false');

    // Ends before threshold -> never flashes true
    await view.render(<Probe active={false} delayMs={250} />);
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(view.container.querySelector('output')?.textContent).toBe('false');

    // Sustained -> turns true after threshold, and hides immediately on completion
    await view.render(<Probe active={true} delayMs={250} />);
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    expect(view.container.querySelector('output')?.textContent).toBe('true');

    await view.render(<Probe active={false} delayMs={250} />);
    expect(view.container.querySelector('output')?.textContent).toBe('false');
  });
});
