"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2, Bookmark, Loader2, TrendingUp } from "lucide-react";
import Link from "next/link";

interface Post {
  id: string;
  caption: string;
  media_url: string;
  media_type: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  provider_id: string;
  profiles?: {
    full_name: string;
    username: string;
    avatar_url: string;
  };
  provider_businesses?: {
    business_name: string;
  };
  is_liked?: boolean;
  is_bookmarked?: boolean;
}

export default function Feed() {
  const supabase = createClient();
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'foryou' | 'explore'>('foryou');
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    loadFeed();
  }, [tab]);

  const loadFeed = async () => {
    try {
      setLoading(true);

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);

      // Fetch posts
      const { data: postsData, error } = await supabase
        .from("feed_posts")
        .select(`
          *,
          profiles:provider_id (
            full_name,
            username,
            avatar_url
          ),
          provider_businesses:provider_id (
            business_name
          )
        `)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      // If user is logged in, check which posts they've liked/bookmarked
      if (user) {
        const postsWithInteractions = await Promise.all(
          (postsData || []).map(async (post) => {
            const [likes, bookmarks] = await Promise.all([
              supabase
                .from("feed_likes")
                .select("id")
                .eq("post_id", post.id)
                .eq("user_id", user.id)
                .single(),
              supabase
                .from("feed_bookmarks")
                .select("id")
                .eq("post_id", post.id)
                .eq("user_id", user.id)
                .single()
            ]);

            return {
              ...post,
              is_liked: !!likes.data,
              is_bookmarked: !!bookmarks.data
            };
          })
        );

        setPosts(postsWithInteractions);
      } else {
        setPosts(postsData || []);
      }

    } catch (error) {
      console.error("Feed load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!userId) {
      router.push("/login");
      return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    try {
      if (post.is_liked) {
        // Unlike
        await supabase
          .from("feed_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", userId);

        await supabase
          .from("feed_posts")
          .update({ likes_count: post.likes_count - 1 })
          .eq("id", postId);

        setPosts(posts.map(p => 
          p.id === postId 
            ? { ...p, is_liked: false, likes_count: p.likes_count - 1 }
            : p
        ));
      } else {
        // Like
        await supabase
          .from("feed_likes")
          .insert({ post_id: postId, user_id: userId });

        await supabase
          .from("feed_posts")
          .update({ likes_count: post.likes_count + 1 })
          .eq("id", postId);

        setPosts(posts.map(p => 
          p.id === postId 
            ? { ...p, is_liked: true, likes_count: p.likes_count + 1 }
            : p
        ));
      }
    } catch (error) {
      console.error("Like error:", error);
    }
  };

  const handleBookmark = async (postId: string) => {
    if (!userId) {
      router.push("/login");
      return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    try {
      if (post.is_bookmarked) {
        // Remove bookmark
        await supabase
          .from("feed_bookmarks")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", userId);

        setPosts(posts.map(p => 
          p.id === postId ? { ...p, is_bookmarked: false } : p
        ));
      } else {
        // Add bookmark
        await supabase
          .from("feed_bookmarks")
          .insert({ post_id: postId, user_id: userId });

        setPosts(posts.map(p => 
          p.id === postId ? { ...p, is_bookmarked: true } : p
        ));
      }
    } catch (error) {
      console.error("Bookmark error:", error);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen pt-20 bg-gray-50">
        <div className="max-w-2xl mx-auto flex items-center justify-center min-h-[50vh]">
          <Loader2 size={40} className="animate-spin text-accent" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-20 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        {/* Tabs */}
        <div className="sticky top-16 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setTab('foryou')}
              className={`flex-1 py-4 text-sm font-semibold lowercase transition relative ${
                tab === 'foryou'
                  ? 'text-accent'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              for you
              {tab === 'foryou' && (
                <motion.div
                  layoutId="feedTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setTab('explore')}
              className={`flex-1 py-4 text-sm font-semibold lowercase transition relative ${
                tab === 'explore'
                  ? 'text-accent'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              explore
              {tab === 'explore' && (
                <motion.div
                  layoutId="feedTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
          </div>
        </div>

        {/* Posts */}
        <div className="py-4 space-y-6">
          {posts.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
              <TrendingUp size={64} className="text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2 lowercase">no posts yet</h3>
              <p className="text-gray-600 mb-6 lowercase">
                be the first to share your work!
              </p>
              <Link
                href="/posts/create"
                className="inline-block px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
              >
                create post
              </Link>
            </div>
          ) : (
            posts.map((post, index) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl shadow-lg overflow-hidden"
              >
                {/* Post Header */}
                <div className="p-4 flex items-center gap-3">
                  <Link href={`/business/${post.profiles?.username}`}>
                    {post.profiles?.avatar_url ? (
                      <img
                        src={post.profiles.avatar_url}
                        alt={post.profiles.full_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                        <span className="text-accent font-bold">
                          {post.profiles?.full_name?.charAt(0) || '?'}
                        </span>
                      </div>
                    )}
                  </Link>
                  <div className="flex-1">
                    <Link href={`/business/${post.profiles?.username}`}>
                      <p className="font-semibold hover:text-accent transition">
                        {post.provider_businesses?.business_name || post.profiles?.full_name}
                      </p>
                    </Link>
                    <p className="text-xs text-gray-600">
                      {new Date(post.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>

                {/* Media */}
                <div className="w-full aspect-square bg-black">
                  {post.media_type === 'video' ? (
                    <video
                      src={post.media_url}
                      controls
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={post.media_url}
                      alt="Post"
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>

                {/* Actions */}
                <div className="p-4">
                  <div className="flex items-center gap-4 mb-3">
                    <button
                      onClick={() => handleLike(post.id)}
                      className="flex items-center gap-2 hover:text-red-500 transition"
                    >
                      <Heart
                        size={24}
                        className={post.is_liked ? 'fill-red-500 text-red-500' : ''}
                      />
                      <span className="text-sm font-semibold">{post.likes_count}</span>
                    </button>
                    <button className="flex items-center gap-2 hover:text-accent transition">
                      <MessageCircle size={24} />
                      <span className="text-sm font-semibold">{post.comments_count}</span>
                    </button>
                    <button className="hover:text-accent transition">
                      <Share2 size={24} />
                    </button>
                    <button
                      onClick={() => handleBookmark(post.id)}
                      className="ml-auto hover:text-accent transition"
                    >
                      <Bookmark
                        size={24}
                        className={post.is_bookmarked ? 'fill-accent text-accent' : ''}
                      />
                    </button>
                  </div>

                  {/* Caption */}
                  {post.caption && (
                    <p className="text-sm">
                      <Link
                        href={`/business/${post.profiles?.username}`}
                        className="font-semibold hover:text-accent transition mr-2"
                      >
                        {post.provider_businesses?.business_name}
                      </Link>
                      {post.caption}
                    </p>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}