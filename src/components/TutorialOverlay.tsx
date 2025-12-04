import { useEffect, useRef } from 'react';
import { useTutorialStore } from '../store/tutorialStore';
import { useGameStore } from '../store/gameStore';
import { gameRegistry } from '../config/gameRegistry';

const TOOLTIP_FADE = 'transition-opacity duration-300 ease-in-out';

// CSS for animated arrow
const arrowStyles = `
.arrow-left {
    position: relative;
    cursor: pointer;
}

.arrow-left span {
    display: block;
    width: 12px;
    height: 12px;
    border-bottom: 3px solid #3b82f6;
    border-right: 3px solid #3b82f6;
    transform: rotate(45deg);
    margin: -6px;
    animation: arrow-animate 2s infinite;
}

.arrow-left span:nth-child(2) {
    animation-delay: -0.2s;
}

.arrow-left span:nth-child(3) {
    animation-delay: -0.4s;
}

@keyframes arrow-animate {
    0% {
        opacity: 0;
        transform: rotate(45deg) translate(-20px, -20px);
    }
    50% {
        opacity: 1;
    }
    100% {
        opacity: 0;
        transform: rotate(45deg) translate(20px, 20px);
    }
}

/* Auto-scroll animation for QB grid */
@keyframes auto-scroll {
    0% {
        transform: translateY(0);
    }
    25% {
        transform: translateY(-20px);
    }
    75% {
        transform: translateY(0);
    }
    100% {
        transform: translateY(0);
    }
}

.tutorial-scroll-hint {
    animation: auto-scroll 3s ease-in-out infinite;
    pointer-events: auto; /* Ensure clicks still work */
}
`;

// Inject styles if not already present
if (typeof document !== 'undefined' && !document.getElementById('tutorial-arrow-styles')) {
  const style = document.createElement('style');
  style.id = 'tutorial-arrow-styles';
  style.innerHTML = arrowStyles;
  document.head.appendChild(style);
}

// Animated arrow component
const AnimatedArrow = () => {
  const tutorialStep = useTutorialStore((s) => s.tutorialStep);
  const isStep1 = tutorialStep === 1;
  
  return (
    <div className="flex items-center justify-center mb-2">
      <div 
        className="arrow-left" 
        style={{ 
          transform: isStep1 ? 'rotate(0deg)' : 'rotate(90deg)' // Point down for step 1, left for others
        }}
      >
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
};

export const TutorialOverlay = () => {
  const tutorialStep = useTutorialStore((s) => s.tutorialStep);
  const setTutorialStep = useTutorialStore((s) => s.setTutorialStep);
  const completeTutorial = useTutorialStore((s) => s.completeTutorial);
  const timeoutRef = useRef<number | null>(null);
  const inputListenerRef = useRef<(() => void) | null>(null);
  const cachedAnchorRect = useRef<DOMRect | null>(null);

  // Get current round count from registry
  const { currentGameId, mode } = useGameStore().gameSession;
  const rounds = (currentGameId && mode && gameRegistry[currentGameId]?.modes[mode]?.rounds) || 20;

  // Steps with dynamic round count
const steps = [
  {
    target: '#tutorial-placeholder',
      text: `There will be ${rounds} Rounds. Each Round Random Team will be Displayed`,
    duration: 4000, // Increased from 3000ms to 4000ms
  },
  {
    target: '#tutorial-placeholder',
    text: 'Select the QB who has the most Career Wins.',
    duration: null, // Wait for input event
  },
  {
    target: '#tutorial-placeholder',
    text: "That's it! Now you know how to play!",
    duration: 2000,
  },
];

  // Cache the anchor position when tutorial starts with delay to ensure DOM is rendered
  useEffect(() => {
    if (tutorialStep === 0 && !cachedAnchorRect.current) {
      // Add 100ms delay to ensure DOM is fully rendered
      const timer = setTimeout(() => {
        const el = document.querySelector('#tutorial-placeholder');
        if (el) {
          cachedAnchorRect.current = el.getBoundingClientRect();
        }
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [tutorialStep]);

  // Apply scroll animation to QB grid during step 1
  useEffect(() => {
    const qbGrid = document.querySelector('.grid.grid-cols-3.gap-2');
    // Find the scrollable container - on mobile it's the overflow-y-auto container, on desktop it might be different
    const scrollableContainer = qbGrid?.closest('.overflow-y-auto') || 
                               qbGrid?.closest('.h-\\[200px\\]') || 
                               qbGrid;
    
    if (scrollableContainer && qbGrid) {
      if (tutorialStep === 1) {
        // Only apply animation if the container is actually scrollable
        const isScrollable = scrollableContainer.scrollHeight > scrollableContainer.clientHeight;
        
        if (isScrollable) {
          qbGrid.classList.add('tutorial-scroll-hint');
          
          // Add scroll listener to disable animation when user scrolls
          const handleScroll = () => {
            qbGrid.classList.remove('tutorial-scroll-hint');
            scrollableContainer.removeEventListener('scroll', handleScroll);
          };
          
          scrollableContainer.addEventListener('scroll', handleScroll);
          
          // Cleanup function
          return () => {
            qbGrid.classList.remove('tutorial-scroll-hint');
            scrollableContainer.removeEventListener('scroll', handleScroll);
          };
        }
      } else {
        qbGrid.classList.remove('tutorial-scroll-hint');
      }
    }
  }, [tutorialStep]);

  // Step 0: Show tooltip above team, auto-advance after 4s or skip to step 2 if QB selected
  useEffect(() => {
    if (tutorialStep === 0) {
      const handleInput = () => {
        // If QB is selected during step 0, skip to step 2
        if (timeoutRef.current) {
          window.clearTimeout(timeoutRef.current);
        }
        setTutorialStep(2);
      };
      
      // Listen for QB selection during step 0
      const input = document.getElementById('qb-input');
      if (input) input.addEventListener('input', handleInput, { once: true });
      window.addEventListener('tutorial-qb-selected', handleInput, { once: true });
      
      // Auto-advance to step 1 after 4 seconds
      timeoutRef.current = window.setTimeout(() => setTutorialStep(1), steps[0].duration!);
      
      return () => { 
        if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
        if (input) input.removeEventListener('input', handleInput);
        window.removeEventListener('tutorial-qb-selected', handleInput);
      };
    }
    return;
  }, [tutorialStep, setTutorialStep]);

  // Step 1: Wait for input or selection, then advance immediately
  useEffect(() => {
    if (tutorialStep === 1) {
      const handleInput = () => {
        // Advance immediately when QB is selected
          setTutorialStep(2);
      };
      // Listen for input changes or QB selection
      const input = document.getElementById('qb-input');
      if (input) input.addEventListener('input', handleInput, { once: true });
      // Listen for custom event for QB selection (if needed)
      window.addEventListener('tutorial-qb-selected', handleInput, { once: true });
      inputListenerRef.current = () => {
        if (input) input.removeEventListener('input', handleInput);
        window.removeEventListener('tutorial-qb-selected', handleInput);
      };
      return () => { if (inputListenerRef.current) inputListenerRef.current(); };
    }
    return;
  }, [tutorialStep, setTutorialStep]);

  // Step 2: Show tooltip above score, auto-complete after 1.5s
  useEffect(() => {
    if (tutorialStep === 2) {
      timeoutRef.current = window.setTimeout(() => completeTutorial(), steps[2].duration!);
      return () => { if (timeoutRef.current) window.clearTimeout(timeoutRef.current); };
    }
    return;
  }, [tutorialStep, completeTutorial]);

  if (tutorialStep < 0 || tutorialStep > 2) return null;

  // Use cached anchor position for consistent positioning
  const anchorRect = cachedAnchorRect.current;
  const step = steps[tutorialStep];

  // Tooltip position logic
  let style: React.CSSProperties = { top: '10%', left: '50%', transform: 'translateX(-50%)' };
  if (anchorRect) {
    // Check if we're on mobile (screen width < 640px)
    const isMobile = window.innerWidth < 640;
    
    // Different positioning for mobile vs desktop
    const topOffset = isMobile ? 80 : 160; // 160 for desktop, 80 for mobile (raised higher)
    
    style = {
      position: 'fixed',
      top: `${anchorRect.top + topOffset}px`,
      left: `${anchorRect.left + anchorRect.width / 2}px`,
      transform: 'translate(-50%, -50%)',
      zIndex: 9999,
      pointerEvents: 'none',
      maxWidth: 340,
    };
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      <div
        className={`absolute ${TOOLTIP_FADE} opacity-100`}
        style={style}
      >
        <div className="bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 px-6 py-4 rounded-lg shadow-lg text-xl font-semibold text-neutral-800 dark:text-neutral-200 pointer-events-none select-none" style={{ minWidth: 220, maxWidth: 340, textAlign: 'center' }}>
          {tutorialStep === 0 && <AnimatedArrow />}
          {step.text}
          {tutorialStep === 1 && <AnimatedArrow />}
        </div>
      </div>
    </div>
  );
}; 