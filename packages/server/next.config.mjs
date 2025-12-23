/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@shiny-ai/agents', '@shiny-ai/bridge'],
  },
};

export default nextConfig;
