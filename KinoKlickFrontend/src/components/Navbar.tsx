import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { Search, Film, Tv, Menu, X, Home, List, LogOut, ChevronDown, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface SearchSuggestions {
  query: string;
  movieSuggestions: string[];
  seriesSuggestions: string[];
}

export default function Navbar({ isScrolled }: { isScrolled: boolean }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [username, setUsername] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalInputRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setUsername(localStorage.getItem('username') || 'User');
    }
  }, []);

  // Debounce search suggestions
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSuggestions(null);
      setShowSuggestions(false);
      return;
    }

    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/search/suggestions?q=${encodeURIComponent(searchQuery)}&limit=5`
        );
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data);
          setShowSuggestions(true);
          setSelectedIndex(-1);
        }
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close suggestions when clicking outside (desktop only)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Disable body scroll when mobile menu or search modal is open
  useEffect(() => {
    if (isMobileMenuOpen || isSearchModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen, isSearchModalOpen]);

  // Focus input when search modal opens
  useEffect(() => {
    if (isSearchModalOpen && modalInputRef.current) {
      setTimeout(() => modalInputRef.current?.focus(), 100);
    }
  }, [isSearchModalOpen]);

  const allSuggestions = [
    ...(suggestions?.movieSuggestions || []).map(s => ({ title: s, type: 'movie' as const })),
    ...(suggestions?.seriesSuggestions || []).map(s => ({ title: s, type: 'series' as const }))
  ];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || allSuggestions.length === 0) {
      if (e.key === 'Enter') {
        handleSearch();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < allSuggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          const selected = allSuggestions[selectedIndex];
          navigateToSearch(selected.title);
        } else {
          handleSearch();
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setIsSearchModalOpen(false);
        inputRef.current?.blur();
        modalInputRef.current?.blur();
        break;
    }
  };

  const navigateToSearch = (query: string) => {
    setShowSuggestions(false);
    setSearchQuery(query);
    setIsSearchModalOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      setIsSearchModalOpen(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleSuggestionClick = (title: string) => {
    navigateToSearch(title);
  };

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
    }
    router.push('/auth');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const menuItems = [
    { href: '/', icon: Home, label: 'Home' },
    { href: '/movies', icon: Film, label: 'Movies' },
    { href: '/series', icon: Tv, label: 'Series' },
    { href: '/watchlist', icon: List, label: 'Watchlist' },
  ];

  return (
    <>
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? 'bg-black/95 backdrop-blur-md shadow-lg' : 'bg-gradient-to-b from-black/80 to-transparent'
        }`}
      >
        <div className="container mx-auto flex items-center justify-between px-6 py-4">
          {/* Left: Logo + Desktop Nav */}
          <div className="flex items-center gap-8">
            <Link href="/" className="text-2xl font-bold text-cyan-400 hover:text-cyan-300 transition-colors">
              <Image
                src="https://lebwork.b-cdn.net/stuff/kinoklickLogo.png"
                alt="KinoKlick logo"
                className="h-10 w-auto"
              />
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex gap-6 text-sm">
              <Link href="/movies" className="hover:text-cyan-400 transition-colors">Movies</Link>
              <Link href="/series" className="hover:text-cyan-400 transition-colors">Series</Link>
              <Link href="/watchlist" className="hover:text-cyan-400 transition-colors">Watchlist</Link>
            </nav>
          </div>

          {/* Right: Search + Profile/Menu */}
          <div className="flex items-center gap-3">
            {/* Desktop Search Bar */}
            <div ref={searchRef} className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none z-10" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => searchQuery.length >= 2 && suggestions && setShowSuggestions(true)}
                className="bg-neutral-800/50 border border-neutral-700 rounded-full pl-9 pr-4 py-2 text-sm w-48 lg:w-64 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                autoComplete="off"
              />

              {/* Desktop Search Suggestions Dropdown */}
              <AnimatePresence>
                {showSuggestions && suggestions && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full mt-2 w-full lg:w-96 bg-neutral-900 border border-neutral-800 rounded-lg shadow-2xl overflow-hidden"
                  >
                    {isLoading ? (
                      <div className="p-4 text-center text-neutral-400 text-sm">
                        Loading...
                      </div>
                    ) : allSuggestions.length === 0 ? (
                      <div className="p-4 text-center text-neutral-400 text-sm">
                        No suggestions found
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-y-auto">
                        {suggestions.movieSuggestions.length > 0 && (
                          <div>
                            <div className="px-4 py-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider bg-neutral-800/50 flex items-center gap-2">
                              <Film className="w-3 h-3" />
                              Movies
                            </div>
                            {suggestions.movieSuggestions.map((movie, idx) => {
                              const globalIdx = idx;
                              return (
                                <button
                                  key={`movie-${idx}`}
                                  onClick={() => handleSuggestionClick(movie)}
                                  className={`w-full text-left px-4 py-3 hover:bg-neutral-800 transition-colors flex items-center gap-3 group ${
                                    selectedIndex === globalIdx ? 'bg-neutral-800' : ''
                                  }`}
                                >
                                  <Search className="w-4 h-4 text-neutral-500 group-hover:text-cyan-400 transition-colors" />
                                  <span className="text-sm text-neutral-200 group-hover:text-white">
                                    {movie}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {suggestions.seriesSuggestions.length > 0 && (
                          <div>
                            <div className="px-4 py-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider bg-neutral-800/50 flex items-center gap-2">
                              <Tv className="w-3 h-3" />
                              Series
                            </div>
                            {suggestions.seriesSuggestions.map((series, idx) => {
                              const globalIdx = suggestions.movieSuggestions.length + idx;
                              return (
                                <button
                                  key={`series-${idx}`}
                                  onClick={() => handleSuggestionClick(series)}
                                  className={`w-full text-left px-4 py-3 hover:bg-neutral-800 transition-colors flex items-center gap-3 group ${
                                    selectedIndex === globalIdx ? 'bg-neutral-800' : ''
                                  }`}
                                >
                                  <Search className="w-4 h-4 text-neutral-500 group-hover:text-cyan-400 transition-colors" />
                                  <span className="text-sm text-neutral-200 group-hover:text-white">
                                    {series}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Search Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsSearchModalOpen(true)}
              className="md:hidden p-2 hover:bg-neutral-800 rounded-lg transition-colors"
            >
              <Search className="w-5 h-5" />
            </motion.button>

            {/* Desktop Profile Menu */}
            <div ref={profileRef} className="hidden sm:block relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity group"
              >
                <div className="w-8 h-8 rounded bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                  {getInitials(username)}
                </div>
                <ChevronDown className={`w-4 h-4 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 top-full mt-2 w-48 bg-neutral-900 border border-neutral-800 rounded-lg shadow-2xl overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-neutral-800">
                      <p className="text-sm font-semibold text-white">{username}</p>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className={`w-full px-4 py-3 text-left text-sm hover:bg-neutral-800 transition-colors flex items-center gap-2 ${token ? 'text-red-500' : 'text-green-500'}`}
                    >
                      {token ? (
                        <LogOut className="w-4 h-4" />
                      ) : (
                        <LogIn className="w-4 h-4" />
                      )}
                      {token ? 'Sign Out' : 'Sign In'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Menu Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMobileMenuOpen(true)}
              className="sm:hidden p-2 hover:bg-neutral-800 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </motion.button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Search Modal */}
      <AnimatePresence>
        {isSearchModalOpen && (
          <>
            {/* Backdrop with Blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSearchModalOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-50"
            />

            {/* Search Modal Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25 }}
              className="fixed inset-x-4 top-20 z-50 max-w-2xl mx-auto"
            >
              <div className="bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden border border-neutral-800">
                {/* Search Input */}
                <div className="p-6 border-b border-neutral-800">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400 pointer-events-none" />
                    <input
                      ref={modalInputRef}
                      type="text"
                      placeholder="Search movies & series..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="w-full bg-neutral-800 text-white pl-12 pr-12 py-4 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                      autoComplete="off"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setSuggestions(null);
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Suggestions */}
                <div className="max-h-96 overflow-y-auto">
                  {isLoading ? (
                    <div className="p-8 text-center text-neutral-400">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-8 h-8 border-4 border-cyan-400 border-t-transparent rounded-full mx-auto"
                      />
                    </div>
                  ) : suggestions && allSuggestions.length > 0 ? (
                    <>
                      {suggestions.movieSuggestions.length > 0 && (
                        <div>
                          <div className="px-6 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider bg-neutral-800/50 flex items-center gap-2">
                            <Film className="w-4 h-4" />
                            Movies
                          </div>
                          {suggestions.movieSuggestions.map((movie, idx) => {
                            const globalIdx = idx;
                            return (
                              <button
                                key={`movie-${idx}`}
                                onClick={() => handleSuggestionClick(movie)}
                                className={`w-full text-left px-6 py-4 hover:bg-neutral-800 transition-colors flex items-center gap-3 group ${
                                  selectedIndex === globalIdx ? 'bg-neutral-800' : ''
                                }`}
                              >
                                <Search className="w-5 h-5 text-neutral-500 group-hover:text-cyan-400 transition-colors" />
                                <span className="text-base text-neutral-200 group-hover:text-white">
                                  {movie}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {suggestions.seriesSuggestions.length > 0 && (
                        <div>
                          <div className="px-6 py-3 text-xs font-semibold text-neutral-500 uppercase tracking-wider bg-neutral-800/50 flex items-center gap-2">
                            <Tv className="w-4 h-4" />
                            Series
                          </div>
                          {suggestions.seriesSuggestions.map((series, idx) => {
                            const globalIdx = suggestions.movieSuggestions.length + idx;
                            return (
                              <button
                                key={`series-${idx}`}
                                onClick={() => handleSuggestionClick(series)}
                                className={`w-full text-left px-6 py-4 hover:bg-neutral-800 transition-colors flex items-center gap-3 group ${
                                  selectedIndex === globalIdx ? 'bg-neutral-800' : ''
                                }`}
                              >
                                <Search className="w-5 h-5 text-neutral-500 group-hover:text-cyan-400 transition-colors" />
                                <span className="text-base text-neutral-200 group-hover:text-white">
                                  {series}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : searchQuery.length >= 2 ? (
                    <div className="p-8 text-center text-neutral-400">
                      No suggestions found
                    </div>
                  ) : (
                    <div className="p-8 text-center text-neutral-400">
                      <Search className="w-12 h-12 mx-auto mb-3 text-neutral-600" />
                      <p className="text-sm">Start typing to search...</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-xs bg-neutral-900 z-50 shadow-2xl"
            >
              {/* Header */}
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-lg font-bold">
                    {getInitials(username)}
                  </div>
                  <div>
                    <p className="font-bold text-white">{username}</p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-white" />
                </motion.button>
              </div>
              {/* seperator */}
              <div className="border-t border-neutral-800" />

              {/* Menu Items */}
              <nav className="p-6 space-y-2">
                {menuItems.map((item, index) => (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-neutral-800 transition-colors group"
                    >
                      <item.icon className="w-5 h-5 text-neutral-400 group-hover:text-cyan-400 transition-colors" />
                      <span className="text-white group-hover:text-cyan-400 transition-colors">
                        {item.label}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </nav>

              {/* Sign Out Button */}
              <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-neutral-800">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSignOut}
                  className={`w-full px-4 py-3 text-left rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-3 ${token ? 'text-red-500' : 'text-green-500'}`}
                >
                  <LogOut className="w-5 h-5" />
                  {token ? 'Sign Out' : 'Sign In'}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}