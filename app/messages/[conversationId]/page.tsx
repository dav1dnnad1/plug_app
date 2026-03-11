"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Send,
  ArrowLeft,
  Star,
  MoreVertical,
  Image as ImageIcon,
  AlertTriangle,
  Check,
  CheckCheck,
} from "lucide-react";
import Link from "next/link";

interface Message {
  id: string;
  sender_id: string;
  body: string;
  redacted: boolean;
  attachments: string[];
  is_read: boolean;
  created_at: string;
}

export default function ChatPage({ params }: { params: { conversationId: string } }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();
  const router = useRouter();
  const conversationId = params.conversationId;

  useEffect(() => {
    loadChat();
    subscribeToMessages();
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadChat = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      setCurrentUser(profile);

      // Parse conversation ID to get other user ID
      const userIds = conversationId.split("_");
      const otherUserId = userIds.find(id => id !== user.id);

      if (!otherUserId) {
        console.error("Invalid conversation ID");
        return;
      }

      // Load other user profile
      const { data: otherProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", otherUserId)
        .single();

      setOtherUser(otherProfile);

      // Load messages
      const { data: messagesData } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      setMessages(messagesData || []);

      // Mark messages as read
      await supabase
        .from("messages")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .eq("receiver_id", user.id)
        .eq("is_read", false);

    } catch (error) {
      console.error("Error loading chat:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const detectProhibitedContent = (text: string): boolean => {
    // Phone number patterns
    const phonePattern = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
    // URL patterns
    const urlPattern = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|(\w+\.\w{2,})/gi;
    // Email patterns
    const emailPattern = /[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}/gi;
    // Social media handles
    const socialPattern = /@\w+|facebook\.com|instagram\.com|twitter\.com|whatsapp/gi;

    return (
      phonePattern.test(text) ||
      urlPattern.test(text) ||
      emailPattern.test(text) ||
      socialPattern.test(text)
    );
  };

  const redactMessage = (text: string): string => {
    let redacted = text;
    
    // Redact phone numbers
    redacted = redacted.replace(
      /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
      "[phone number removed]"
    );
    
    // Redact URLs
    redacted = redacted.replace(
      /(https?:\/\/[^\s]+)|(www\.[^\s]+)|(\w+\.\w{2,})/gi,
      "[link removed]"
    );
    
    // Redact emails
    redacted = redacted.replace(
      /[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}/gi,
      "[email removed]"
    );
    
    // Redact social media
    redacted = redacted.replace(
      /@\w+/g,
      "[social handle removed]"
    );

    return redacted;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !currentUser || !otherUser) return;

    setSending(true);

    try {
      const hasProhibitedContent = detectProhibitedContent(newMessage);
      
      if (hasProhibitedContent) {
        setShowWarning(true);
        setTimeout(() => setShowWarning(false), 5000);

        // Log circumvention attempt
        await supabase.from("circumvention_logs").insert([
          {
            reporter_id: currentUser.id,
            suspect_body: newMessage,
          },
        ]);
      }

      const finalMessage = hasProhibitedContent 
        ? redactMessage(newMessage)
        : newMessage;

      // Send message
      const { error } = await supabase.from("messages").insert([
        {
          conversation_id: conversationId,
          sender_id: currentUser.id,
          receiver_id: otherUser.id,
          body: finalMessage,
          redacted: hasProhibitedContent,
          is_read: false,
        },
      ]);

      if (error) throw error;

      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading chat...</p>
        </div>
      </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Conversation not found</p>
          <button
            onClick={() => router.push("/messages")}
            className="px-6 py-3 bg-accent text-white rounded-full hover:opacity-90"
          >
            Back to Messages
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-4 flex flex-col">
      {/* Header */}
      <div className="bg-white/70 backdrop-blur-lg border-b border-gray-200 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={() => router.push("/messages")}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>

          <Link
            href={`/profile/${otherUser.username}`}
            className="flex items-center gap-3 flex-1 hover:opacity-80 transition"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-accent to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {otherUser.username[0].toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold">{otherUser.full_name || otherUser.username}</h3>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {otherUser.average_plugz_rating && (
                  <>
                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                    <span>{otherUser.average_plugz_rating.toFixed(1)}</span>
                    <span>•</span>
                  </>
                )}
                <span className="lowercase">{otherUser.provider_title || "plug user"}</span>
              </div>
            </div>
          </Link>

          <button className="p-2 hover:bg-gray-100 rounded-lg transition">
            <MoreVertical className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Warning Banner */}
      {showWarning && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-red-50 border-l-4 border-red-500 px-4 py-3"
        >
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <p className="text-sm text-red-800">
              <strong>Warning:</strong> Sharing contact info outside the platform is prohibited. Your message has been filtered.
            </p>
          </div>
        </motion.div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-accent" />
              </div>
              <p className="text-gray-600 lowercase">no messages yet. start the conversation!</p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isOwn = message.sender_id === currentUser?.id;
              const showTimestamp = index === 0 || 
                new Date(message.created_at).getTime() - new Date(messages[index - 1].created_at).getTime() > 300000; // 5 mins

              return (
                <div key={message.id}>
                  {showTimestamp && (
                    <div className="text-center text-xs text-gray-500 my-4">
                      {new Date(message.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                  
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                        isOwn
                          ? "bg-accent text-white"
                          : "bg-white border border-gray-200"
                      }`}
                    >
                      {message.redacted && (
                        <div className="flex items-center gap-2 text-xs mb-2 opacity-75">
                          <AlertTriangle className="w-3 h-3" />
                          <span>filtered message</span>
                        </div>
                      )}
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {message.body}
                      </p>
                      <div className={`flex items-center gap-1 mt-1 text-xs ${isOwn ? "text-white/70" : "text-gray-500"}`}>
                        <span>
                          {new Date(message.created_at).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isOwn && (
                          message.is_read ? (
                            <CheckCheck className="w-3 h-3" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )
                        )}
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-white/70 backdrop-blur-lg border-t border-gray-200 px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSend} className="flex items-end gap-3">
            <div className="flex-1 bg-white border border-gray-200 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-accent focus-within:border-transparent transition">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder="type a message..."
                rows={1}
                className="w-full resize-none focus:outline-none text-sm"
                style={{ maxHeight: "120px" }}
              />
            </div>

            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              className="p-4 bg-accent text-white rounded-full hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>

          <p className="text-xs text-gray-500 mt-2 text-center lowercase">
            keep all communication on plug for your protection
          </p>
        </div>
      </div>
    </div>
  );
}