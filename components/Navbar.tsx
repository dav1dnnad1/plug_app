"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const supabase = createClient();
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [accountType, setAccountType] = useState<string | null>(null);

  useEffect(() => {
    // Load initial session
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);

      // Fetch user account type if logged in
      if (data.session?.user) {
        const { data: userData } = await supabase
          .from("users")
          .select("account_type")
          .eq("id", data.session.user.id)
          .single();
        
        setAccountType(userData?.account_type || null);
      }
    };

    loadSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);

        if (session?.user) {
          const { data: userData } = await supabase
            .from("users")
            .select("account_type")
            .eq("id", session.user.id)
            .single();
          
          setAccountType(userData?.account_type || null);
        } else {
          setAccountType(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setSession(null);
      setAccountType(null);
      router.push("/");
      router.refresh();
    }
  };

  return (
    <header className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-sm border-b border-gray-100 z-50">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href={session ? "/dashboard" : "/"} className="text-2xl hero-title lowercase">
          plug<span className="text-accent">.</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-gray-700">
          <Link href="/categories" className="hover:text-accent transition">
            categories
          </Link>

          <Link href="/explore" className="hover:text-accent transition">
            explore
          </Link>

          <a href="#how" className="hover:text-accent transition">
            how it works
          </a>

          {!session ? (
            <>
              {/* Not logged in - show auth links */}
              <Link
                href="/add-plug"
                className="ml-4 px-4 py-2 rounded-full border border-gray-200 text-sm hover:border-accent transition"
              >
                become a plug
              </Link>

              <Link href="/login" className="ml-3 btn-accent">
                login
              </Link>

              <Link
                href="/signup"
                className="ml-3 px-4 py-2 rounded-full border border-gray-200 hover:border-accent transition"
              >
                sign up
              </Link>
            </>
          ) : (
            <>
              {/* Logged in - show role-based links */}
              <Link href="/dashboard" className="hover:text-accent transition">
                dashboard
              </Link>

              {accountType === "service_provider" && (
                <Link href="/add-plug" className="hover:text-accent transition">
                  add plug
                </Link>
              )}

              <Link href="/messages" className="hover:text-accent transition">
                messages
              </Link>

              <Link href="/profile" className="hover:text-accent transition">
                profile
              </Link>

              <button
                onClick={handleLogout}
                className="ml-4 px-4 py-2 rounded-full border border-gray-200 text-sm hover:border-red-400 hover:text-red-600 transition"
              >
                logout
              </button>
            </>
          )}
        </nav>

        {/* Mobile Menu */}
        <div className="md:hidden">
          <button className="px-3 py-2 rounded-md border border-gray-200">
            menu
          </button>
        </div>
      </div>
    </header>
  );
}