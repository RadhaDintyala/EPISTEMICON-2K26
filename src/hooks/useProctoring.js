import { useCallback, useEffect, useRef, useState } from 'react';
import { participantApi } from '../services/api.js';

/**
 * Browser-based proctoring hook for active competition sessions.
 * Monitors Page Visibility (tab switching), clipboard events (copy/cut/paste),
 * and Fullscreen state. Logs incidents to the server and surfaces calm warnings
 * without automatic disqualification.
 */
export function useProctoring({ active, token, level }) {
  const [isFullscreen, setIsFullscreen] = useState(
    () => Boolean(typeof document !== 'undefined' && document.fullscreenElement)
  );
  const [warnings, setWarnings] = useState([]);
  const [incidentCount, setIncidentCount] = useState(0);
  const lastLogRef = useRef({});

  const recordViolation = useCallback(
    (type, details, userMessage) => {
      if (!active || !token) return;

      // Debounce identical rapid-fire events within 1500ms
      const now = Date.now();
      if (lastLogRef.current[type] && now - lastLogRef.current[type] < 1500) {
        return;
      }
      lastLogRef.current[type] = now;

      setIncidentCount((c) => c + 1);
      const id = `${type}-${now}`;
      setWarnings((prev) => [{ id, type, message: userMessage, timestamp: new Date().toISOString() }, ...prev].slice(0, 4));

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
          'Fullscreen mode was exited. Please re-enter fullscreen to continue your session cleanly. This incident has been recorded for administrator review.'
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
          'Tab switch or window minimisation detected. Please remain on the competition screen; this event has been logged.'
        );
      }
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
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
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
  };
}
