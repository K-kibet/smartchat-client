import { useContext, useEffect, useState } from "react";
import { ChatContext } from "../context/ChatContext";
import { AuthContext } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import Message from "./Message";

const Messages = () => {
  const [messages, setMessages] = useState([]);
  const { data } = useContext(ChatContext);
  const { currentUser } = useContext(AuthContext);

  useEffect(() => {
    if (!data.chatId) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", data.chatId)
        .order("created_at", { ascending: true });

      setMessages(msgs || []);

      if (currentUser && msgs && msgs.length > 0) {
        await supabase
          .from("chat_members")
          .update({ last_read_at: new Date().toISOString() })
          .eq("chat_id", data.chatId)
          .eq("user_id", currentUser.id);
      }
    };

    fetchMessages();

    const channel = supabase
      .channel(`messages_${data.chatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${data.chatId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
          if (currentUser && payload.new.sender_id !== currentUser.id) {
            supabase
              .from("chat_members")
              .update({ last_read_at: new Date().toISOString() })
              .eq("chat_id", data.chatId)
              .eq("user_id", currentUser.id);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${data.chatId}`,
        },
        () => fetchMessages()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.chatId]);

  return (
    <div className="messages">
      {messages.length === 0 && data.chatId && (
        <div className="noMessages">
          <p>No messages yet</p>
          <span>Send a message to start the conversation</span>
        </div>
      )}
      {messages.map((m) => (
        <Message message={m} key={m.id} />
      ))}
    </div>
  );
};

export default Messages;
