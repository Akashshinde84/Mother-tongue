import { createContext, useContext, useEffect, useState } from "react";
import { getActiveProfile, readState, switchProfile, updateActiveProfile, writeState } from "../services/storage.js";
const AccountContext = createContext(null);
const PreferencesContext = createContext(null);
export function AccountProvider({ children }) {
  const [profile, setProfile] = useState(() => getActiveProfile());
  const account = {
    data: profile,
    loading: false,
    error: "",
    setData: setProfile,
    retry: () => setProfile(getActiveProfile()),
  };
  return (
    <AccountContext.Provider value={account}>
      {children}
    </AccountContext.Provider>
  );
}
export const useAccount = () => useContext(AccountContext);
const defaults = {
  largeText: false,
  reduceMotion: false,
};
export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("learning-preferences"));
      return {
        largeText: saved?.largeText === true,
        reduceMotion: saved?.reduceMotion === true,
      };
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.largeText = preferences.largeText;
    document.documentElement.dataset.reduceMotion = preferences.reduceMotion;
  }, [preferences]);
  const save = (next) => {
    localStorage.setItem("learning-preferences", JSON.stringify(next));
    setPreferences(next);
  };
  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        save,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}
export const usePreferences = () => useContext(PreferencesContext);
