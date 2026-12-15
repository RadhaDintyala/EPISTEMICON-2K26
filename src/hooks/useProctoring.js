import { useCallback, useEffect, useRef, useState } from 'react';
import { participantApi } from '../services/api.js';

const EXIT_VIOLATION_TYPES = new Set(['fullscreen_exit', 'tab_switch', 'window_blur']);

/**
 * Browser-based proctoring hook for active competition sessions.
 * Monitors Fullscreen exits, Page Visibility (tab switching/minimising),
 * window focus loss, and clipboard events (copy/cut/paste).
 * Issues a single warning on the first exit/focus violation and invokes
 * onSecondExitViolation on the second violation to end the session.
 */
export function useProctoring({
  active,
  token,
  level,
  initialExitViolations = 0,
  onSecondExitViolation,
}) {
  const [isFullscreen, setIsFullscreen] = useState(
    () => Boolean(typeof document !== 'undefined' && document.fullscreenElement)
  );
  const [warnings, setWarnings] = useState([]);
  const [incidentCount, setIncidentCount] = useState(0);
  const [exitViolationCount, setExitViolationCount] = useState(initialExitViolations);

  const lastLogRef = useRef({});
  const lastExitAtRef = useRef(0);
  const exitCountRef = useRef(initialExitViolations);
  const terminationFiredRef = useRef(false);
  const onSecondExitRef = useRef(onSecondExitViolation);

  useEffect(() => {
    onSecondExitRef.current = onSecondExitViolation;
  }, [onSecondExitViolation]);

  useEffect(() => {
    if (initialExitViolations > exitCountRef.current) {
      exitCountRef.current = initialExitViolations;
      setExitViolationCount(initialExitViolations);
    }
  }, [initialExitViolations]);

  const recordViolation = useCallback(
    (type, details, userMessage) => {
      if (!active || !token || terminationFiredRef.current) return;

      const now = Date.now();
      const isExitViolation = EXIT_VIOLATION_TYPES.has(type);

      if (isExitViolation) {
        // Coalesce simultaneous exit signals (e.g. Esc + Alt+Tab firing fullscreenchange, blur, visibilitychange together)
        if (now - lastExitAtRef.current < 2000) {
          return;
        }
        lastExitAtRef.current = now;

        const nextExitCount = exitCountRef.current + 1;
        exitCountRef.current = nextExitCount;
        setExitViolationCount(nextExitCount);
        setIncidentCount((c) => c + 1);

        if (nextExitCount >= 2) {
          terminationFiredRef.current = true;
          setWarnings([]);
          onSecondExitRef.current?.({ type, details });
          return;
        }

        // First violation: display warning once
        const id = `${type}-${now}`;
        setWarnings([
          {
            id,
            type,
            isFinalWarning: true,
            message:
              'Final Warning (1 of 1): Exiting fullscreen, switching tabs, or minimising the quiz window is prohibited. Repeating any of these actions will immediately end your session and submit your score up to this point.',
            timestamp: new Date().toISOString(),
          },
        ]);

        participantApi
          .logViolation(token, { type, level, details })
          .then((res) => {
            const serverCount = Number(res?.data?.exitViolationCount || 0);
            if (serverCount >= 2 && !terminationFiredRef.current) {
              terminationFiredRef.current = true;
              exitCountRef.current = serverCount;
              setExitViolationCount(serverCount);
              setWarnings([]);
              onSecondExitRef.current?.({ type, details });
            }
          })
          .catch(() => {
            // Silent ignore if network momentarily blips during proctoring log
          });
        return;
      }

      // Clipboard / non-exit violations: debounce identical rapid-fire events within 1500ms
      if (lastLogRef.current[type] && now - lastLogRef.current[type] < 1500) {
        return;
      }
      lastLogRef.current[type] = now;

      setIncidentCount((c) => c + 1);
      const id = `${type}-${now}`;
      setWarnings((prev) =>
        [{ id, type, message: userMessage, timestamp: new Date().toISOString() }, ...prev].slice(0, 3)
      );

      participantApi.logViolation(token, { type, level, details }).catch(() => {
        // Silent retry/ignore if network momentarily blips during proctoring log
      });
    },
    [active, token, level]
  );

  const dismissWarning = useCallback((id) => {
    setWarnings((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const enterFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const currentlyFs = Boolean(document.fullscreenElement);
      setIsFullscreen(currentlyFs);
      if (active && !currentlyFs) {
        recordViolation(
          'fullscreen_exit',
          'Participant exited fullscreen mode during active level.',
          'Fullscreen mode was exited.'
        );
      }
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, [active, recordViolation]);

  useEffect(() => {
    if (!active) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation(
          'tab_switch',
          'Browser tab became hidden or window was minimised.',
          'Tab switch or window minimisation detected.'
        );
      }
    };

    const handleWindowBlur = () => {
      recordViolation(
        'window_blur',
        'Competition window lost focus (tab switch, window switch, or minimisation).',
        'Window focus loss detected.'
      );
    };

    const handleCopy = (e) => {
      e.preventDefault();
      recordViolation(
        'copy_attempt',
        'Blocked copy operation inside active competition interface.',
        'Copying content is restricted during the active competition. This attempt has been logged.'
      );
    };

    const handleCut = (e) => {
      e.preventDefault();
      recordViolation(
        'cut_attempt',
        'Blocked cut operation inside active competition interface.',
        'Cutting content is restricted during the active competition. This attempt has been logged.'
      );
    };

    const handlePaste = (e) => {
      e.preventDefault();
      recordViolation(
        'paste_attempt',
        'Blocked paste operation inside active competition interface.',
        'Pasting external content is restricted during the active competition. Please type your responses directly.'
      );
    };

    const handleKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'c') {
        e.preventDefault();
        recordViolation(
          'copy_attempt',
          'Blocked keyboard copy shortcut.',
          'Copy shortcut is disabled during the competition. This attempt has been recorded.'
        );
      } else if (key === 'x') {
        e.preventDefault();
        recordViolation(
          'cut_attempt',
          'Blocked keyboard cut shortcut.',
          'Cut shortcut is disabled during the competition. This attempt has been recorded.'
        );
      } else if (key === 'v') {
        e.preventDefault();
        recordViolation(
          'paste_attempt',
          'Blocked keyboard paste shortcut.',
          'Paste shortcut is disabled during the competition. Please enter your answers manually.'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, recordViolation]);

  return {
    isFullscreen,
    enterFullscreen,
    warnings,
    dismissWarning,
    incidentCount,
    exitViolationCount,
  };
}
