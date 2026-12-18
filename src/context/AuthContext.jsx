import React, { createContext, useCallback, useContext, useState } from 'react';
import { adminApi, participantApi } from '../services/api.js';

const AuthContext = createContext(null);

/**
 * Holds authentication tokens exclusively in React memory (never localStorage or sessionStorage).
 */
export function AuthProvider({ children }) {
  const [participantToken, setParticipantToken] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [participantSubmissions, setParticipantSubmissions] = useState([]);
  const [eventState, setEventState] = useState(null);
  const [freshRegistration, setFreshRegistration] = useState(null);

  const [adminToken, setAdminToken] = useState(null);
  const [admin, setAdmin] = useState(null);

  const setRegisteredSession = useCallback((token, participantData) => {
    setParticipantToken(token);
    setParticipant(participantData);
    setParticipantSubmissions([]);
    setFreshRegistration({
      participantId: participantData.participantId,
      fullName: participantData.fullName,
    });
  }, []);

  const refreshParticipant = useCallback(async () => {
    if (!participantToken) return null;
    const data = await participantApi.me(participantToken);
    setParticipant(data.participant);
    setParticipantSubmissions(data.submissions || []);
    setEventState(data.event || null);
    return data;
  }, [participantToken]);

  const clearParticipantSession = useCallback(() => {
    setParticipantToken(null);
    setParticipant(null);
    setParticipantSubmissions([]);
    setFreshRegistration(null);
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const res = await adminApi.login({ email, password });
    setAdminToken(res.data.token);
    setAdmin(res.data.admin);
    return res.data;
  }, []);

  const bootstrapAdmin = useCallback(async (name, email, password) => {
    const res = await adminApi.bootstrap({ name, email, password });
    setAdminToken(res.data.token);
    setAdmin(res.data.admin);
    return res.data;
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        participantToken,
        participant,
        setParticipant,
        participantSubmissions,
        setParticipantSubmissions,
        eventState,
        setEventState,
        freshRegistration,
        setRegisteredSession,
        refreshParticipant,
        clearParticipantSession,
        adminToken,
        admin,
        loginAdmin,
        bootstrapAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
