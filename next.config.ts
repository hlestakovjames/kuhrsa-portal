import type { NextConfig } from "next";

const electionPortalUrl = "https://kuhrsa-election-portal.vercel.app/";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/dashboard/elections",
        destination: electionPortalUrl,
        permanent: false,
      },
      {
        source: "/dashboard/elections/:path*",
        destination: electionPortalUrl,
        permanent: false,
      },
      {
        source: "/administration/elections",
        destination: electionPortalUrl,
        permanent: false,
      },
      {
        source: "/administration/elections/:path*",
        destination: electionPortalUrl,
        permanent: false,
      },
      {
        source: "/administration/reports/elections",
        destination: electionPortalUrl,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
