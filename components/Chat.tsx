"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Chat({
  conversationId,
  currentUserId,
}: {
  conversationId: string;
  currentUserId: string;
}) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const supabase = createClient();

  useEffect(() => {
    let mounted = true;

    const loadMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (mounted && data) setMessages(data);
    };

    loadMessages();

    // Subscribe to new messages
    const channel = supabase
      .channel(`public:messages:conversation=${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setMessages((prev) => [...prev, payload.new]);
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      channel.unsubscribe();
    };
  }, [conversationId, supabase]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);

    // Basic filter to redact phone numbers/links before sending
    const phoneRegex = /(\+?\d{7,15})/g;
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    let redacted = false;
    let body = text;

    if (phoneRegex.test(body) || urlRegex.test(body)) {
      body = body.replace(phoneRegex, "[phone removed]");
      body = body.replace(urlRegex, "[link removed]");
      redacted = true;

      // Log circumvention attempt
      await supabase.from("circumvention_logs").insert([
        {
          booking_id: null,
          reporter_id: currentUserId,
          suspect_body: text,
        },
      ]);
    }

    const { error } = await supabase.from("messages").insert([
      {
        conversation_id: conversationId,
        sender_id: currentUserId,
        body,
        redacted,
      },
    ]);

    if (error) {
      console.error("Failed to send message:", error);
      alert("Failed to send message. Please try again.");
    }

    setText("");
    setLoading(false);
  }

  return (
    <div className="w-full max-w-3xl mx-auto bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg border border-white/60 overflow-hidden">
      <div className="h-96 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[70%] p-3 rounded-xl ${
              m.sender_id === currentUserId
                ? "bg-accent text-white ml-auto"
                : "bg-gray-100 text-gray-900"
            }`}
          >
            <div className="text-sm">{m.body}</div>
            {m.redacted && (
              <div className="text-xs mt-1 opacity-70">
                (Message was filtered)
              </div>
            )}
            <div className="text-xs mt-1 opacity-70">
              {new Date(m.created_at).toLocaleTimeString()}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="p-4 border-t border-gray-200 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="Type a message..."
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="px-6 py-2 bg-accent text-white rounded-xl hover:bg-accent/90 transition disabled:opacity-50"
        >
          {loading ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}