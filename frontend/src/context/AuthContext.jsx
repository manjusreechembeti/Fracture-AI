import React, { createContext, useContext, useState, useEffect } from "react";
import { API_BASE_URL, isGradioBackend } from "../services/analysisService";

const AuthContext = createContext(null);

const STORAGE_KEY_USER = "fracture_ai_user";
const STORAGE_KEY_TOKEN = "fracture_ai_token";
const STORAGE_KEY_REMEMBER = "fracture_ai_remember";
const STORAGE_KEY_USERS = "fracture_ai_registered_users";

export const VALID_ROLES = ["Doctor", "Patient", "Researcher"];

export function getDashboardRouteForRole(role) {
  if (role === "Patient") return "/patient/dashboard";
  if (role === "Researcher") return "/researcher/dashboard";
  return "/doctor/dashboard";
}

export const DEMO_ACCOUNTS = [
  {
    email: "doctor@hospital.org",
    username: "doctor",
    password: "medical2026",
    name: "Dr. V. Tarankanti",
    role: "Doctor",
    title: "Radiology Fellow",
    specialty: "Musculoskeletal Radiology",
    institution: "University Hospital",
    avatar: "VT",
  },
  {
    email: "patient@hospital.org",
    username: "patient",
    password: "patient2026",
    name: "James R. Miller",
    role: "Patient",
    title: "Patient Portal",
    patientId: "PT-8821",
    institution: "Outpatient Clinic",
    avatar: "JM",
  },
  {
    email: "researcher@mura-ai.org",
    username: "researcher",
    password: "mura2026",
    name: "Dr. Sarah Jenkins",
    role: "Researcher",
    title: "Lead Clinical Researcher",
    researchFocus: "MURA & YOLOv7 Comparative Validation",
    institution: "Stanford ML Group Collaboration",
    avatar: "SJ",
  },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const remember = localStorage.getItem(STORAGE_KEY_REMEMBER) === "true";
      const storage = remember ? localStorage : sessionStorage;

      const storedUser = storage.getItem(STORAGE_KEY_USER);
      const storedToken = storage.getItem(STORAGE_KEY_TOKEN);

      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      }
    } catch (err) {
      console.warn("Failed to restore session:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const persistSession = (userData, sessionToken, rememberMe) => {
    try {
      localStorage.setItem(STORAGE_KEY_REMEMBER, rememberMe ? "true" : "false");
      const target = rememberMe ? localStorage : sessionStorage;
      const other = rememberMe ? sessionStorage : localStorage;
      other.removeItem(STORAGE_KEY_USER);
      other.removeItem(STORAGE_KEY_TOKEN);
      target.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
      target.setItem(STORAGE_KEY_TOKEN, sessionToken);
    } catch (err) {
      console.warn("Storage error:", err);
    }
  };

  const login = async (identifier, password, rememberMe = true, selectedRole = null) => {
    const cleanId = (identifier || "").trim().toLowerCase();
    const cleanPw = (password || "").trim();

    let registeredList = [];
    try {
      registeredList = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || "[]");
    } catch (_) {
      registeredList = [];
    }

    let isDemoMatched = false;
    let matched = registeredList.find(
      (u) =>
        (u.email.toLowerCase() === cleanId || (u.username && u.username.toLowerCase() === cleanId)) &&
        u.password === cleanPw
    );

    if (!matched) {
      matched = DEMO_ACCOUNTS.find(
        (a) =>
          (a.email.toLowerCase() === cleanId || a.username.toLowerCase() === cleanId) &&
          a.password === cleanPw
      );
      isDemoMatched = Boolean(matched);
    }

    if (matched) {
      // Registered accounts are strictly locked to their registered role; demo accounts preserve demo switching
      const registeredRole = VALID_ROLES.includes(matched.role) ? matched.role : "Patient";
      const activeRole =
        isDemoMatched && VALID_ROLES.includes(selectedRole) ? selectedRole : registeredRole;

      const userData = {
        ...matched,
        role: activeRole,
        patientId:
          activeRole === "Patient"
            ? matched.patientId || `PT-${Math.floor(1000 + Math.random() * 9000)}`
            : undefined,
      };
      const sessionToken = `fracture-session-${Date.now()}`;

      setUser(userData);
      setToken(sessionToken);
      persistSession(userData, sessionToken, rememberMe);

      return { success: true, user: userData };
    }

    // Attempt Flask /api/login only when connected to a Flask backend
    if (!isGradioBackend(API_BASE_URL)) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: cleanId, password: cleanPw }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            const activeRole = VALID_ROLES.includes(data.user.role)
              ? data.user.role
              : "Researcher";
            const userData = {
              ...data.user,
              role: activeRole,
              avatar: (data.user.name || "FR")
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase(),
            };
            const sessionToken = data.token || `fracture-session-${Date.now()}`;
            setUser(userData);
            setToken(sessionToken);
            persistSession(userData, sessionToken, rememberMe);
            return { success: true, user: userData };
          }
        }
      } catch (_) {
        // Backend offline; fall through to standard error
      }
    }

    return {
      success: false,
      error: "Invalid credentials. Select a demo account or register a new profile.",
    };
  };

  const register = async (userData) => {
    try {
      const cleanEmail = (userData.email || "").trim().toLowerCase();
      let registeredList = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || "[]");

      const existing =
        registeredList.find((u) => u.email.toLowerCase() === cleanEmail) ||
        DEMO_ACCOUNTS.find((u) => u.email.toLowerCase() === cleanEmail);

      if (existing) {
        return { success: false, error: "An account with this email already exists." };
      }

      const role = VALID_ROLES.includes(userData.role) ? userData.role : "Doctor";
      const initials = (userData.fullName || userData.name || "FR")
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const newUser = {
        email: cleanEmail,
        username: cleanEmail.split("@")[0],
        password: userData.password,
        name: (userData.fullName || userData.name || "").trim(),
        role,
        title:
          role === "Patient"
            ? "Patient Portal"
            : role === "Researcher"
            ? userData.researchFocus || "AI Imaging Researcher"
            : userData.specialty || "Clinical Physician",
        specialty: role === "Doctor" ? userData.specialty || "Orthopedics / Radiology" : undefined,
        researchFocus: role === "Researcher" ? userData.researchFocus || "Medical Computer Vision" : undefined,
        institution:
          userData.institution?.trim() ||
          (role === "Patient" ? "Outpatient Self-Service" : "Medical Research Center"),
        patientId:
          role === "Patient"
            ? userData.patientId?.trim() || `PT-${Math.floor(1000 + Math.random() * 9000)}`
            : undefined,
        avatar: initials || "FR",
      };

      registeredList.push(newUser);
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(registeredList));

      return { success: true, user: newUser };
    } catch (_) {
      return { success: false, error: "Registration failed due to browser storage error." };
    }
  };

  const logout = async () => {
    if (!isGradioBackend(API_BASE_URL)) {
      try {
        await fetch(`${API_BASE_URL}/api/logout`, { method: "POST" });
      } catch (_) {
        // Ignore network errors during logout
      }
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_REMEMBER);
    sessionStorage.removeItem(STORAGE_KEY_USER);
    sessionStorage.removeItem(STORAGE_KEY_TOKEN);
  };

  const updateUser = (updatedFields) => {
    if (!user) return;
    const updated = { ...user, ...updatedFields };
    setUser(updated);
    try {
      if (localStorage.getItem(STORAGE_KEY_USER)) {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated));
      } else {
        sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated));
      }
    } catch (e) {
      console.warn("Storage update error:", e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        updateUser,
        demoAccounts: DEMO_ACCOUNTS,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
