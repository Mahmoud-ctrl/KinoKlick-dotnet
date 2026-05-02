import Link from "next/link";
import { Film, Tv, List, Mail } from "lucide-react";
import Image from "next/image";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-neutral-950 border-t border-neutral-800 mt-auto">
      <div className="container mx-auto px-6 py-12">
        <div className="flex flex-col items-center justify-center gap-8">
          {/* Logo */}
          <Link href="/" className="hover:opacity-80 transition-opacity">
            <Image
              src="https://lebwork.b-cdn.net/stuff/kinoklickLogo.png"
              alt="KinoKlick logo"
              className="h-12 w-auto"
            />
          </Link>

          {/* Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-neutral-400">
            <Link href="/movies" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
              <Film className="w-4 h-4" />
              Movies
            </Link>
            <Link href="/series" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
              <Tv className="w-4 h-4" />
              Series
            </Link>
            <Link href="/watchlist" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
              <List className="w-4 h-4" />
              Watchlist
            </Link>
            <a href="mailto:support@kinoklick.com" className="hover:text-cyan-400 transition-colors flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Contact
            </a>
          </nav>

          {/* Divider */}
          <div className="w-full max-w-md h-px bg-neutral-800" />

          {/* Copyright */}
          <div className="text-center text-sm text-neutral-500">
            <p>© {currentYear} KinoKlick. All rights reserved.</p>
            <p className="mt-2">Your favorite destination for movies and series.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}