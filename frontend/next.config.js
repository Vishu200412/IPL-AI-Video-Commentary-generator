/** @type {import('next').NextConfig} */
const nextConfig = {
  // Add the backend URL to environment variables accessible by the Next.js app
  env: {
    NEXT_PUBLIC_BACKEND_URL:
      process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000",
  },
};

export default nextConfig;
