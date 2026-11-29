import React, { useState, useEffect, useRef, startTransition } from 'react';

/**
 * Premium 4-Second Enterprise Branded Intro Screen for FlowMint
 * 
 * Timeline:
 * 0.0 - 0.7s: Warm off-white canvas + subtle geometric line element fade-in
 * 0.7 - 1.6s: FlowMint brand symbol geometric line-drawing assembly
 * 1.6 - 2.6s: FLOWMINT wordmark reveals with subtle upward slide & opacity
 * 2.6 - 3.5s: Tagline "Streamlining Manufacturing Operations" fades in
 * 3.5 - 4.0s: Smooth fade-out transition into the enterprise application
 */
export default function IntroScreen({ onComplete }) {
  const [fadingOut, setFadingOut] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = typeof window !== 'undefined' && 
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeOutDelay = prefersReducedMotion ? 1200 : 3500;
    const completeDelay = prefersReducedMotion ? 1500 : 4000;

    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
    }, fadeOutDelay);

    const finishTimer = setTimeout(() => {
      // Use startTransition to prevent React 19 hydration interruption (#421)
      startTransition(() => {
        if (onCompleteRef.current) {
          onCompleteRef.current();
        }
      });
    }, completeDelay);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, []); // Run strictly once on mount so parent re-renders don't cancel/restart timers

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-500 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: '#FAF9F6' }} // Warm ivory / subtle off-white
      aria-label="FlowMint Loading Screen"
      role="status"
    >
      <div className="relative flex flex-col items-center justify-center px-6 max-w-lg w-full text-center">
        
        {/* Subtle geometric framing line: 0.0s - 0.7s */}
        <div className="flowmint-guide-line mb-8 w-12 h-[1.5px] bg-[#0f4c3a]/25 rounded-full" />

        {/* Brand Symbol Geometric Line-Assembly: 0.7s - 1.6s */}
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-6 flex items-center justify-center">
          <svg
            viewBox="0 0 80 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            {/* Flow Mint Leaf Arc 1 */}
            <path
              d="M40 10C56.5685 10 70 23.4315 70 40C70 48.2843 66.6421 55.7843 61.2132 61.2132C55.7843 66.6421 48.2843 70 40 70C23.4315 70 10 56.5685 10 40C10 31.7157 13.3579 24.2157 18.7868 18.7868"
              stroke="#0f4c3a"
              strokeWidth="3.5"
              strokeLinecap="round"
              className="flowmint-path-outer"
            />
            {/* Inner Flow Dynamic S-Curve */}
            <path
              d="M26 54C26 38 54 42 54 26"
              stroke="#0f4c3a"
              strokeWidth="3.5"
              strokeLinecap="round"
              className="flowmint-path-inner"
            />
            {/* Balanced Geometric Center Anchor */}
            <circle
              cx="40"
              cy="40"
              r="3.5"
              fill="#0f4c3a"
              className="flowmint-center-dot"
            />
          </svg>
        </div>

        {/* FLOWMINT Wordmark: 1.6s - 2.6s */}
        <div className="flowmint-wordmark flex flex-col items-center">
          <h1
            className="text-2xl sm:text-3xl font-semibold tracking-[0.22em] text-[#0f4c3a] uppercase select-none"
            style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
          >
            FLOWMINT
          </h1>
        </div>

        {/* Tagline: 2.6s - 3.5s */}
        <p
          className="flowmint-tagline mt-3 text-xs sm:text-sm font-medium tracking-wide text-gray-600 select-none"
          style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
        >
          Streamlining Manufacturing Operations
        </p>

        {/* Bottom subtle baseline */}
        <div className="flowmint-bottom-line mt-8 w-8 h-[1px] bg-gray-300/60" />
      </div>
    </div>
  );
}
