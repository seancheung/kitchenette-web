import type { Language } from "../app/context";
import { type RecipeInput, request } from "./api";

export interface AISettings {
  provider: "openai" | "anthropic";
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
}

export type AISettingsInput = Omit<AISettings, "hasApiKey"> & { apiKey?: string };

export type AIRecipe = Omit<RecipeInput, "cover" | "steps"> & {
  steps: { sourceKeys: string[]; title: string; body: string }[];
};

export type AIAssistRequest = { language: Language } & (
  | { mode: "extract"; text: string }
  | { mode: "polish"; recipe: AIRecipe; instructions?: string }
);

export const aiApi = {
  settings(signal?: AbortSignal) {
    return request<AISettings>("/ai/settings", { cache: "no-store", signal });
  },
  saveSettings(input: AISettingsInput) {
    return request<AISettings>("/ai/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  },
  assist(input: AIAssistRequest, signal?: AbortSignal) {
    return request<AIRecipe>("/ai/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
  },
};
