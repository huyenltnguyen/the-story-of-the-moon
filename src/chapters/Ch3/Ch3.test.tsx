import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import Ch3 from '@/chapters/Ch3/Ch3';

let viewportState = {
  isNearViewport: false,
  isVisible: false,
};

let reducedMotion = false;

const sceneHandle = {
  setWithMoon: vi.fn(),
  setShowEclipse: vi.fn(),
  setShowFullMoon: vi.fn(),
  setShowLunarEclipse: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  dispose: vi.fn(),
};

const mockCreateEarthMoonScene = vi.fn(() => sceneHandle);

// Real scenes are a new object each time and start running.
function createFreshScene() {
  const scene = {
    running: true,
    setWithMoon: vi.fn(),
    setShowEclipse: vi.fn(),
    setShowFullMoon: vi.fn(),
    setShowLunarEclipse: vi.fn(),
    pause: vi.fn(() => {
      scene.running = false;
    }),
    resume: vi.fn(() => {
      scene.running = true;
    }),
    dispose: vi.fn(() => {
      scene.running = false;
    }),
  };
  return scene;
}

function useFreshScenes() {
  const scenes: ReturnType<typeof createFreshScene>[] = [];
  mockCreateEarthMoonScene.mockImplementation(() => {
    const scene = createFreshScene();
    scenes.push(scene);
    return scene;
  });
  return scenes;
}

vi.mock('@/hooks/useReducedMotion', () => ({
  useReducedMotion: () => reducedMotion,
}));

vi.mock('@/hooks/useViewportActivity', () => ({
  useViewportActivity: () => ({
    targetRef: { current: null },
    ...viewportState,
  }),
}));

vi.mock('@/components/ScrollyChapter/ScrollyChapter', () => ({
  ScrollyChapter: ({
    visual,
    steps,
    onActiveStepChange,
  }: {
    visual: React.ReactNode;
    steps: Array<{ id: string; content: React.ReactNode }>;
    onActiveStepChange: (id: string) => void;
  }) => (
    <div>
      {visual}
      {steps.map((step) => (
        <article key={step.id}>
          {step.content}
          <button type="button" onClick={() => onActiveStepChange(step.id)}>
            Go to {step.id}
          </button>
        </article>
      ))}
    </div>
  ),
}));

vi.mock('@/three/earthMoonScene', () => ({
  createEarthMoonScene: mockCreateEarthMoonScene,
}));

describe('Ch3', () => {
  beforeEach(() => {
    viewportState = {
      isNearViewport: false,
      isVisible: false,
    };
    reducedMotion = false;
    vi.clearAllMocks();
    mockCreateEarthMoonScene.mockImplementation(() => sceneHandle);
  });

  it('should render the chapter intro and step headings with their explanatory copy', () => {
    render(<Ch3 />);

    expect(
      screen.getByText(
        /Most moons are too small for their gravity to influence the planets they orbit/
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: "Tides are the Moon's most visible signature",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'When sunlight is blocked by the Moon',
      })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
    expect(
      screen.getByText(
        /A solar eclipse occurs when the Moon passes directly between Earth and the Sun\./
      )
    ).toBeInTheDocument();
  });

  it('should render a static scale note instead of the scroll-reactive status label', async () => {
    viewportState = {
      isNearViewport: true,
      isVisible: false,
    };

    render(<Ch3 />);

    expect(screen.getByText('not to scale')).toBeInTheDocument();
    expect(
      screen.queryByText('orbit · tidal pull active')
    ).not.toBeInTheDocument();

    await waitFor(() => {
      expect(sceneHandle.setWithMoon).toHaveBeenCalledWith(true);
      expect(sceneHandle.setShowEclipse).toHaveBeenCalledWith(false);
      expect(sceneHandle.setShowFullMoon).toHaveBeenCalledWith(false);
      expect(sceneHandle.setShowLunarEclipse).toHaveBeenCalledWith(false);
    });

    expect(mockCreateEarthMoonScene).toHaveBeenCalledWith(expect.anything(), {
      animate: true,
    });
  });

  it('should keep the same stepped content under reduced motion while disabling scene animation', async () => {
    reducedMotion = true;
    viewportState = {
      isNearViewport: true,
      isVisible: true,
    };

    render(<Ch3 />);

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);

    await waitFor(() => {
      expect(mockCreateEarthMoonScene).toHaveBeenCalledWith(expect.anything(), {
        animate: false,
      });
    });
  });

  it('should keep one running scene when the page is hidden and shown again', async () => {
    const scenes = useFreshScenes();
    viewportState = { isNearViewport: true, isVisible: true };
    const { rerender } = render(<Ch3 />);
    await waitFor(() => {
      expect(scenes[0]?.setWithMoon).toHaveBeenCalled();
    });

    viewportState = { isNearViewport: true, isVisible: false };
    rerender(<Ch3 />);
    expect(scenes[0].running).toBe(false);

    viewportState = { isNearViewport: true, isVisible: true };
    await act(async () => {
      rerender(<Ch3 />);
    });

    expect(mockCreateEarthMoonScene).toHaveBeenCalledTimes(1);
    expect(scenes[0].dispose).not.toHaveBeenCalled();
    expect(scenes[0].running).toBe(true);
  });

  it('should show the lunar eclipse on the scene rebuilt by an animation setting change', async () => {
    const user = userEvent.setup();
    const scenes = useFreshScenes();
    viewportState = { isNearViewport: true, isVisible: true };
    // Rendered without act, as in the browser. act flushes the old scene's
    // cleanup on its own, which hides updates that React would batch with
    // the new scene's arrival.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);

    try {
      root.render(<Ch3 />);
      await waitFor(() => {
        expect(scenes[0]?.setWithMoon).toHaveBeenCalled();
      });
      await user.click(
        screen.getByRole('button', { name: 'Go to lunar-eclipse-alignment' })
      );
      await waitFor(() => {
        expect(scenes[0].setShowLunarEclipse).toHaveBeenLastCalledWith(true);
      });

      reducedMotion = true;
      root.render(<Ch3 />);

      await waitFor(() => {
        expect(scenes[1]?.setShowLunarEclipse).toHaveBeenLastCalledWith(true);
      });
    } finally {
      root.unmount();
      container.remove();
      vi.unstubAllGlobals();
    }
  });
});
