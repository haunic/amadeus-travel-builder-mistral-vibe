import type { DataSource } from "../types";

export interface TravelBuilderConfig {
  baseUrl: string;
  apiKey: string;
}

export interface SelfServiceConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
}

function withoutTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

export function getTravelBuilderConfig(): TravelBuilderConfig | null {
  const apiKey = process.env.AMADEUS_API_KEY;
  if (!apiKey) {
    return null;
  }
  return {
    baseUrl: withoutTrailingSlash(process.env.AMADEUS_GATEWAY_URL || "https://api.amadeus.com"),
    apiKey,
  };
}

export function getSelfServiceConfig(): SelfServiceConfig | null {
  const clientId = process.env.AMADEUS_CLIENT_ID;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return null;
  }
  return {
    baseUrl: withoutTrailingSlash(
      process.env.AMADEUS_SELF_SERVICE_BASE_URL || "https://test.api.amadeus.com",
    ),
    clientId,
    clientSecret,
  };
}

export function getActiveSource(): DataSource {
  if (getTravelBuilderConfig()) {
    return "travel-builder";
  }
  if (getSelfServiceConfig()) {
    return "self-service";
  }
  return "mock";
}
