import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchWithSsrFGuardMock } = vi.hoisted(() => ({
  fetchWithSsrFGuardMock: vi.fn(),
}));

vi.mock("../../infra/net/fetch-guard.js", () => ({
  fetchWithSsrFGuard: fetchWithSsrFGuardMock,
  withStrictGuardedFetchMode: (options: unknown) => options,
  withTrustedEnvProxyGuardedFetchMode: (options: unknown) => options,
}));

import { createWebSearchTool } from "./web-search.js";

describe("web_search Brave request count behavior", () => {
  beforeEach(() => {
    fetchWithSsrFGuardMock.mockReset();
  });

  it("uses maxResults as count in a single Brave API request", async () => {
    fetchWithSsrFGuardMock.mockResolvedValue({
      response: new Response(JSON.stringify({ web: { results: [] } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
      finalUrl: "https://api.search.brave.com/res/v1/web/search",
      release: vi.fn(async () => {}),
    });

    const tool = createWebSearchTool({
      config: {
        tools: {
          web: {
            search: {
              provider: "brave",
              apiKey: "test-brave-key",
              maxResults: 10,
            },
          },
        },
      },
      sandboxed: true,
    });
    await tool?.execute?.("call-1", { query: "openclaw" });

    expect(fetchWithSsrFGuardMock).toHaveBeenCalledTimes(1);
    const request = fetchWithSsrFGuardMock.mock.calls[0]?.[0] as { url?: string };
    const url = new URL(request.url ?? "https://api.search.brave.com/res/v1/web/search");
    expect(url.searchParams.get("count")).toBe("10");
  });
});
