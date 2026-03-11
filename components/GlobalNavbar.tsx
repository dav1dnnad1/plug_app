"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Menu, X, Search, Bell, Plus, User, LogOut, ChevronDown,
  Home, Compass, Grid, MessageSquare, Calendar, LayoutDashboard,
  Package, Settings
} from "lucide-react";

type Mode = "user" | "provider";

interface UserProfile {
  full_name: string;
  username: string;
  avatar_url: string | null;
}

export default function GlobalNavbar() {
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();
  
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accountType, setAccountType] = useState<string | null>(null);
  const [hasBusinessProfile, setHasBusinessProfile] = useState(false);
  const [mode, setMode] = useState<Mode>("user");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationCount, setNotificationCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);

  const isAuthPage = pathname?.startsWith("/login") || 
                     pathname?.startsWith("/signup") || 
                     pathname?.startsWith("/reset-password") ||
                     pathname?.startsWith("/verify-email");

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);

      if (data.session?.user) {
        const metadata = data.session.user.user_metadata;
        setAccountType(metadata?.account_type || "user");
        
        // Load user profile
        const { data: profileData } = await supabase
          .from("profiles")
          .select("full_name, username, avatar_url")
          .eq("id", data.session.user.id)
          .single();
        
        if (profileData) {
          setProfile(profileData);
        }
        
        if (metadata?.account_type === "service_provider" || metadata?.account_type === "both") {
          setMode("provider");
          
          const { data: businessData } = await supabase
            .from("provider_businesses")
            .select("id")
            .eq("user_id", data.session.user.id)
            .single();
          
          setHasBusinessProfile(!!businessData);
        }

        loadNotificationCount(data.session.user.id);
        loadUnreadMessageCount(data.session.user.id);
      }
      setLoading(false);
    };

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        
        if (session?.user) {
          const metadata = session.user.user_metadata;
          setAccountType(metadata?.account_type || "user");
          
          const { data: profileData } = await supabase
            .from("profiles")
            .select("full_name, username, avatar_url")
            .eq("id", session.user.id)
            .single();
          
          if (profileData) {
            setProfile(profileData);
          }
          
          loadNotificationCount(session.user.id);
          loadUnreadMessageCount(session.user.id);
          
          if (metadata?.account_type === "service_provider" || metadata?.account_type === "both") {
            const { data: businessData } = await supabase
              .from("provider_businesses")
              .select("id")
              .eq("user_id", session.user.id)
              .single();
            
            setHasBusinessProfile(!!businessData);
          }
        } else {
          setAccountType(null);
          setProfile(null);
          setHasBusinessProfile(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase]);

  const loadNotificationCount = async (userId: string) => {
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    
    setNotificationCount(count || 0);
  };

  const loadUnreadMessageCount = async (userId: string) => {
    try {
      // Get all conversations for this user
      const { data: conversations } = await supabase
        .from('conversations')
        .select('id')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);

      if (!conversations || conversations.length === 0) {
        setUnreadMessageCount(0);
        return;
      }

      const conversationIds = conversations.map(c => c.id);

      // Count unread messages in these conversations
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .in('conversation_id', conversationIds)
        .neq('sender_id', userId)
        .eq('read', false);

      setUnreadMessageCount(count || 0);
    } catch (error) {
      console.error('Error loading unread messages:', error);
      setUnreadMessageCount(0);
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setSession(null);
      setAccountType(null);
      setProfile(null);
      setHasBusinessProfile(false);
      setProfileMenuOpen(false);
      router.push("/");
      router.refresh();
    }
  };

  const toggleMode = () => {
    const newMode = mode === "user" ? "provider" : "user";
    setMode(newMode);
    setProfileMenuOpen(false);
    
    if (newMode === "provider") {
      if (!hasBusinessProfile) {
        router.push("/provider/onboarding");
      } else {
        router.push("/dashboard");
      }
    } else {
      router.push("/feed");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  if (isAuthPage) return null;
  if (loading) return null;

  return (
    <header className="fixed top-0 left-0 w-full bg-white/95 backdrop-blur-md border-b border-gray-200/50 z-50 shadow-sm">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        
        {/* Logo */}
        <Link 
          href={session ? (mode === "provider" ? "/dashboard" : "/feed") : "/"} 
          className="text-2xl hero-title lowercase font-bold"
        >
          pl<span className="text-accent">u</span>g<span className="text-accent">.</span>
        </Link>

        {/* Desktop Nav - Centered */}
        {session && (
          <nav className="hidden md:flex items-center gap-1 absolute left-1/2 transform -translate-x-1/2">
            {mode === "user" ? (
              // USER MODE WITH ICONS
              <>
                <Link
                  href="/feed"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/feed"
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="lowercase">feed</span>
                </Link>
                <Link
                  href="/explore"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/explore"
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span className="lowercase">explore</span>
                </Link>
                <Link
                  href="/categories"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/categories" || pathname?.startsWith("/categories/")
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span className="lowercase">categories</span>
                </Link>
                <Link
                  href="/bookings"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/bookings"
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="lowercase">bookings</span>
                </Link>
                <Link
                  href="/messages"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all relative ${
                    pathname === "/messages" || pathname?.startsWith("/messages/")
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="lowercase">messages</span>
                  {unreadMessageCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                      {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                    </span>
                  )}
                </Link>
              </>
            ) : (
              // PROVIDER MODE
              <>
                <Link
                  href="/dashboard"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/dashboard"
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span className="lowercase">dashboard</span>
                </Link>
                <Link
                  href="/services/manage"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname?.startsWith("/services") || pathname?.startsWith("/provider/services")
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span className="lowercase">services</span>
                </Link>
                <Link
                  href="/bookings"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    pathname === "/bookings"
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="lowercase">bookings</span>
                </Link>
                <Link
                  href="/messages"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all relative ${
                    pathname === "/messages" || pathname?.startsWith("/messages/")
                      ? "bg-accent/10 text-accent"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="lowercase">messages</span>
                  {unreadMessageCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                      {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                    </span>
                  )}
                </Link>
              </>
            )}
          </nav>
        )}

        {/* Right Side Actions */}
        <div className="flex items-center gap-3 text-sm text-gray-700">
          {!session ? (
            // LOGGED OUT
            <>
              <Link href="/categories" className="hidden md:block hover:text-accent transition lowercase">
                categories
              </Link>
              <Link href="/explore" className="hidden md:block hover:text-accent transition lowercase">
                explore
              </Link>
              <Link
                href="/provider/onboarding"
                className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 hover:border-accent transition lowercase"
              >
                become a plug
              </Link>
              <Link href="/login" className="btn-accent">
                login
              </Link>
              <Link
                href="/signup"
                className="hidden sm:block px-4 py-2 rounded-full border border-gray-200 hover:border-accent transition lowercase"
              >
                sign up
              </Link>
            </>
          ) : (
            // LOGGED IN
            <>
              {/* Search */}
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 hover:bg-gray-100 rounded-full transition"
                title="Search"
              >
                <Search className="w-5 h-5 text-gray-700" />
              </button>

              {/* Notifications */}
              <Link
                href="/notifications"
                className="relative p-2 hover:bg-gray-100 rounded-full transition"
              >
                <Bell className="w-5 h-5 text-gray-700" />
                {notificationCount > 0 && (
                  <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </Link>

              {/* Provider Actions - VISIBLE ON DESKTOP */}
              {mode === "provider" && hasBusinessProfile && (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    href="/services/add"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent/5 rounded-lg transition lowercase"
                  >
                    <Plus className="w-4 h-4" />
                    service
                  </Link>
                  <Link
                    href="/posts/create"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white rounded-lg text-sm font-semibold hover:opacity-90 transition lowercase"
                  >
                    <Plus className="w-4 h-4" />
                    post
                  </Link>
                </div>
              )}

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-2 p-1.5 hover:bg-gray-100 rounded-lg transition"
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name}
                      className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                      <span className="text-accent font-bold text-sm">
                        {profile?.full_name?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                    </div>
                  )}
                  <ChevronDown className="w-4 h-4 text-gray-600" />
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <>
                      {/* Backdrop */}
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setProfileMenuOpen(false)}
                      />
                      
                      {/* Menu */}
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50"
                      >
                        {/* Profile Preview */}
                        {profile && (
                          <div className="px-4 py-3 border-b border-gray-100">
                            <p className="text-sm font-semibold text-gray-900 lowercase">
                              {profile.full_name}
                            </p>
                            <p className="text-xs text-gray-600 lowercase">
                              @{profile.username}
                            </p>
                          </div>
                        )}

                        {/* Warning */}
                        {(accountType === "service_provider" || accountType === "both") && !hasBusinessProfile && (
                          <Link
                            href="/provider/onboarding"
                            onClick={() => setProfileMenuOpen(false)}
                            className="block px-4 py-3 text-sm bg-yellow-50 text-yellow-700 border-b border-yellow-100 hover:bg-yellow-100 transition"
                          >
                            <span className="font-semibold lowercase">⚠️ complete setup</span>
                            <p className="text-xs mt-1 lowercase">register your business first</p>
                          </Link>
                        )}

                        <Link
                          href={`/profile/${profile?.username || ""}`}
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition lowercase"
                        >
                          <User className="w-4 h-4" />
                          view profile
                        </Link>

                        <Link
                          href="/profile/edit"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition lowercase"
                        >
                          <Settings className="w-4 h-4" />
                          settings
                        </Link>

                        {(accountType === "service_provider" || accountType === "both") && (
                          <button
                            onClick={toggleMode}
                            className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition lowercase"
                          >
                            {mode === "user" ? "switch to provider" : "switch to user"}
                          </button>
                        )}

                        <hr className="my-2" />

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition lowercase"
                        >
                          <LogOut className="w-4 h-4" />
                          logout
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile Menu */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden px-3 py-2 rounded-md border border-gray-200 hover:border-accent transition"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search Dropdown */}
      <AnimatePresence>
        {searchOpen && session && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white border-t border-gray-100 shadow-lg"
          >
            <div className="max-w-6xl mx-auto px-6 py-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
                  placeholder="search for services, providers, or categories..."
                  className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase"
                  autoFocus
                />
                <button
                  onClick={handleSearch}
                  className="px-6 py-3 bg-accent text-white rounded-xl hover:bg-accent/90 transition font-semibold lowercase"
                >
                  search
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-gray-100"
          >
            <nav className="px-6 py-4 space-y-4 text-sm">
              {!session ? (
                <>
                  <Link href="/categories" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    categories
                  </Link>
                  <Link href="/explore" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    explore
                  </Link>
                  <Link href="/provider/onboarding" className="block text-accent font-semibold lowercase" onClick={() => setMobileMenuOpen(false)}>
                    become a plug
                  </Link>
                  <Link href="/login" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    login
                  </Link>
                  <Link href="/signup" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    sign up
                  </Link>
                </>
              ) : (
                <>
                  {mode === "provider" ? (
                    <>
                      {!hasBusinessProfile && (
                        <Link href="/provider/onboarding" className="block text-yellow-600 font-semibold lowercase" onClick={() => setMobileMenuOpen(false)}>
                          ⚠️ complete business setup
                        </Link>
                      )}
                      <Link href="/dashboard" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        dashboard
                      </Link>
                      <Link href="/services/manage" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        my services
                      </Link>
                      {hasBusinessProfile && (
                        <>
                          <Link href="/services/add" className="block text-accent font-semibold lowercase" onClick={() => setMobileMenuOpen(false)}>
                            + add service
                          </Link>
                          <Link href="/posts/create" className="block text-accent font-semibold lowercase" onClick={() => setMobileMenuOpen(false)}>
                            + create post
                          </Link>
                        </>
                      )}
                      <Link href="/bookings" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        bookings
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link href="/feed" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        feed
                      </Link>
                      <Link href="/explore" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        explore
                      </Link>
                      <Link href="/categories" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        categories
                      </Link>
                      <Link href="/bookings" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                        bookings
                      </Link>
                    </>
                  )}
                  <Link href="/messages" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    messages {unreadMessageCount > 0 && `(${unreadMessageCount})`}
                  </Link>
                  <Link href="/notifications" className="block hover:text-accent transition lowercase" onClick={() => setMobileMenuOpen(false)}>
                    notifications {notificationCount > 0 && `(${notificationCount})`}
                  </Link>
                </>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}