import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "Cricket Commentary Generator",
  description: "Automated video generation for IPL matches.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav className="navbar">
            <Link href="/" className="logo">
              🏏 IPL Video Generator
            </Link>
            <Link href="/matches" className="nav-link">
              Matches
            </Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
