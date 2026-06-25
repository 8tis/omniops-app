import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Account {
  id: string;
  platform: string;
  name: string;
  avatar?: string;
  status: "active" | "inactive" | "error";
  followers?: number;
  lastSync?: string;
  cookies?: Record<string, string>;
  token?: string;
  authType?: "oauth" | "cookie" | "api";
}

export interface ContentItem {
  id: string;
  title: string;
  content: string;
  platform: string;
  status: "draft" | "scheduled" | "published" | "failed";
  createdAt: string;
  scheduledAt?: string;
  publishedAt?: string;
  tags?: string[];
}

export interface ScheduleItem {
  id: string;
  contentId: string;
  accountId: string;
  scheduledAt: string;
  status: "pending" | "processing" | "completed" | "failed";
  result?: string;
}

export interface AIConfig {
  provider: "openai" | "anthropic" | "custom";
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: "admin" | "operator" | "editor" | "viewer";
  teamId?: string;
}

export interface Team {
  id: string;
  name: string;
  members: User[];
}

interface OmniOpsState {
  accounts: Account[];
  contents: ContentItem[];
  schedules: ScheduleItem[];
  aiConfig: AIConfig;
  user: User | null;
  team: Team | null;
  isAuthenticated: boolean;
  addAccount: (account: Account) => void;
  removeAccount: (id: string) => void;
  updateAccount: (id: string, updates: Partial<Account>) => void;
  addContent: (content: ContentItem) => void;
  updateContent: (id: string, updates: Partial<ContentItem>) => void;
  addSchedule: (schedule: ScheduleItem) => void;
  updateSchedule: (id: string, updates: Partial<ScheduleItem>) => void;
  updateAIConfig: (config: Partial<AIConfig>) => void;
  setUser: (user: User | null) => void;
  setTeam: (team: Team | null) => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useOmniOpsStore = create<OmniOpsState>()(
  persist(
    (set, get) => ({
      accounts: [],
      contents: [],
      schedules: [],
      aiConfig: {
        provider: "openai",
        baseUrl: "https://api.openai.com/v1",
        apiKey: "",
        model: "gpt-4",
        temperature: 0.7,
        maxTokens: 2000,
      },
      user: null,
      team: null,
      isAuthenticated: false,
      addAccount: (account) =>
        set((state) => ({ accounts: [...state.accounts, account] })),
      removeAccount: (id) =>
        set((state) => ({
          accounts: state.accounts.filter((a) => a.id !== id),
        })),
      updateAccount: (id, updates) =>
        set((state) => ({
          accounts: state.accounts.map((a) =>
            a.id === id ? { ...a, ...updates } : a
          ),
        })),
      addContent: (content) =>
        set((state) => ({ contents: [...state.contents, content] })),
      updateContent: (id, updates) =>
        set((state) => ({
          contents: state.contents.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),
      addSchedule: (schedule) =>
        set((state) => ({ schedules: [...state.schedules, schedule] })),
      updateSchedule: (id, updates) =>
        set((state) => ({
          schedules: state.schedules.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),
      updateAIConfig: (config) =>
        set((state) => ({
          aiConfig: { ...state.aiConfig, ...config },
        })),
      setUser: (user) =>
        set({ user, isAuthenticated: !!user }),
      setTeam: (team) => set({ team }),
      login: async (email: string, password: string) => {
        // Demo login - in production this would call an API
        if (email && password) {
          const user: User = {
            id: "1",
            email,
            name: email.split("@")[0],
            role: "admin",
          };
          set({ user, isAuthenticated: true });
          return true;
        }
        return false;
      },
      logout: () => {
        set({ user: null, isAuthenticated: false, team: null });
      },
    }),
    {
      name: "omniops-storage",
      partialize: (state) => ({
        accounts: state.accounts,
        contents: state.contents,
        schedules: state.schedules,
        aiConfig: state.aiConfig,
        user: state.user,
        team: state.team,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
