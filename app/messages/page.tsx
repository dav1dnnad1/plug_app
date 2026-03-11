'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { MessageCircle, Search, Star, Clock } from 'lucide-react';
import Link from 'next/link';

interface Conversation {
  id: string;
  other_user: {
    id: string;
    username: string;
    full_name: string;
    avatar_url?: string;
    average_plugz_rating?: number;
    is_online?: boolean;
  };
  last_message: {
    body: string;
    created_at: string;
    sender_id: string;
  } | null;
  unread_count: number;
}

export default function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Check if we need to start a new conversation
  const newProviderId = searchParams.get('provider');

  useEffect(() => {
    loadCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadConversations();
      
      // If provider param exists, check if conversation exists or create new
      if (newProviderId) {
        handleNewConversation(newProviderId);
      }
    }
  }, [currentUser, newProviderId]);

  const loadCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    setCurrentUser(profile);
  };

  const loadConversations = async () => {
    if (!currentUser) return;

    try {
      // Get all messages where user is sender or receiver
      const { data: messages, error } = await supabase
        .from('messages')
        .select(`
          conversation_id,
          sender_id,
          body,
          created_at,
          sender:profiles!sender_id (
            id,
            username,
            full_name,
            avatar_url,
            average_plugz_rating
          )
        `)
        .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by conversation and get unique conversations
      const conversationMap = new Map();
      
      messages?.forEach((msg: any) => {
        const conversationId = msg.conversation_id;
        
        if (!conversationMap.has(conversationId)) {
          const otherUserId = msg.sender_id === currentUser.id 
            ? msg.receiver_id 
            : msg.sender_id;

          conversationMap.set(conversationId, {
            id: conversationId,
            other_user: msg.sender,
            last_message: {
              body: msg.body,
              created_at: msg.created_at,
              sender_id: msg.sender_id,
            },
            unread_count: 0, // TODO: Implement unread tracking
          });
        }
      });

      setConversations(Array.from(conversationMap.values()));
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewConversation = async (providerId: string) => {
    // Create conversation ID (consistent ordering)
    const conversationId = [currentUser.id, providerId].sort().join('_');
    
    // Check if conversation already exists
    const existing = conversations.find(c => c.id === conversationId);
    
    if (existing) {
      router.push(`/messages/${conversationId}`);
    } else {
      // Load provider info and create new conversation
      const { data: provider } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, average_plugz_rating')
        .eq('id', providerId)
        .single();

      if (provider) {
        router.push(`/messages/${conversationId}`);
      }
    }
  };

  const filteredConversations = searchQuery
    ? conversations.filter(conv =>
        conv.other_user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.other_user.full_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : conversations;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="hero-title text-4xl mb-4 lowercase">
            messages<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 lowercase">
            chat with service providers and customers
          </p>
        </motion.div>

        {/* Search */}
        <div className="mb-6">
          <div className="glass-card p-2 flex items-center gap-2">
            <Search className="w-5 h-5 ml-3 text-gray-400" />
            <input
              type="text"
              placeholder="search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-gray-900 placeholder-gray-400 px-3 py-3 lowercase"
            />
          </div>
        </div>

        {/* Conversations List */}
        {filteredConversations.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-10 text-center"
          >
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <MessageCircle className="w-10 h-10 text-accent" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2 hero-title lowercase">
              no messages yet
            </h2>
            <p className="text-gray-600 mb-6 lowercase">
              start a conversation by booking a service or messaging a provider
            </p>
            <Link href="/explore" className="btn-accent">
              explore services
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {filteredConversations.map((conversation, index) => (
              <motion.div
                key={conversation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  href={`/messages/${conversation.id}`}
                  className="block glass-card p-4 hover:shadow-lg transition-all group"
                >
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-14 h-14 bg-accent rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {conversation.other_user.username[0].toUpperCase()}
                      </div>
                      {conversation.other_user.is_online && (
                        <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 group-hover:text-accent transition truncate lowercase">
                            {conversation.other_user.full_name || conversation.other_user.username}
                          </h3>
                          <p className="text-sm text-gray-600 lowercase">
                            @{conversation.other_user.username}
                          </p>
                        </div>
                        
                        {/* Rating Badge */}
                        {conversation.other_user.average_plugz_rating && (
                          <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full text-xs">
                            <Star className="w-3 h-3 fill-current" />
                            <span className="font-bold">
                              {conversation.other_user.average_plugz_rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Last Message */}
                      {conversation.last_message && (
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-600 truncate lowercase flex-1">
                            {conversation.last_message.sender_id === currentUser?.id && 'you: '}
                            {conversation.last_message.body}
                          </p>
                          <div className="flex items-center gap-2 ml-2">
                            <span className="text-xs text-gray-500">
                              {new Date(conversation.last_message.created_at).toLocaleDateString()}
                            </span>
                            {conversation.unread_count > 0 && (
                              <div className="w-5 h-5 bg-accent rounded-full flex items-center justify-center">
                                <span className="text-xs text-white font-bold">
                                  {conversation.unread_count}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}