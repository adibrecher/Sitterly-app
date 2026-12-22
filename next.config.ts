import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md is the only instruction file for agents, so Next.js should not write its own.
  agentRules: false,
};

export default nextConfig;
