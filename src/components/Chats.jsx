import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { supabase } from "../lib/supabase";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

const Chats = ({ onChatSelect }) => {
  const [chats, setChats] = useState([]);
  const { currentUser } = useContext(AuthContext);
  const { dispatch, data } = useContext(ChatContext);

  useEffect(() => {
    if (!currentUser) return;

    const fetchChats = async () => {
      const { data: memberships } = await supabase
        .from("chat_members")
        .select("chat_id, joined_at")
        .eq("user_id", currentUser.id);

      if (!memberships || memberships.length === 0) {
        setChats([]);
        return;
      }

      const chatIds = memberships.map((m) => m.chat_id);

      const { data: allMembers } = await supabase
        .from("chat_members")
        .select("chat_id, user_id, profiles!inner(id, username, avatar_url, is_online, last_seen)")
        .in("chat_id", chatIds)
        .neq("user_id", currentUser.id);

      const { data: lastMessages } = await supabase
        .from("messages")
        .select("chat_id, text, created_at, sender_id")
        .in("chat_id", chatIds)
        .order("created_at", { ascending: false });

      const lastMsgMap = {};
      if (lastMessages) {
        for (const msg of lastMessages) {
          if (!lastMsgMap[msg.chat_id]) {
            lastMsgMap[msg.chat_id] = msg;
          }
        }
      }

      const chatList = (allMembers || []).map((m) => {
        const partner = m.profiles;
        return {
          chatId: m.chat_id,
          user: partner,
          lastMessage: lastMsgMap[m.chat_id] || null,
          joinedAt: m.joined_at,
        };
      });

      chatList.sort((a, b) => {
        const aTime = a.lastMessage?.created_at || a.joinedAt;
        const bTime = b.lastMessage?.created_at || b.joinedAt;
        return new Date(bTime) - new Date(aTime);
      });

      setChats(chatList);
    };

    fetchChats();

    const channel = supabase
      .channel("chats_list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => fetchChats()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_members" },
        () => fetchChats()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => fetchChats()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const handleSelect = (chat) => {
    dispatch({
      type: "CHANGE_USER",
      payload: { ...chat.user, chatId: chat.chatId },
    });
    onChatSelect && onChatSelect();
  };

  return (
    <div className="chats">
      {chats.length === 0 && (
        <div className="noChats">
          <p>No conversations yet</p>
          <span>Search for users to start chatting</span>
        </div>
      )}
      {chats.map((chat) => (
        <motion.div
          key={chat.chatId}
          className={`userChat ${data.chatId === chat.chatId ? "active" : ""}`}
          onClick={() => handleSelect(chat)}
          whileHover={{ x: 4 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="chatAvatar">
            {chat.user?.avatar_url ? (
              <img src={chat.user.avatar_url} alt="" />
            ) : (
              <div className="avatarFallback">
                {chat.user?.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            {chat.user?.is_online && <span className="onlineDot" />}
          </div>
          <div className="userChatInfo">
            <span>{chat.user?.username}</span>
            <p>
              {chat.lastMessage?.text
                ? chat.lastMessage.text.length > 30
                  ? chat.lastMessage.text.slice(0, 30) + "..."
                  : chat.lastMessage.text
                : "Say hello!"}
            </p>
          </div>
          {chat.lastMessage?.created_at && (
            <span className="chatTime">
              {formatDistanceToNow(new Date(chat.lastMessage.created_at), { addSuffix: false })}
            </span>
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default Chats;
