import React, { useContext, useEffect, useState } from "react";
import { Phone, Video, MoveVertical as MoreVertical, ArrowLeft, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import Messages from "./Messages";
import Input from "./Input";
import CallUI from "./CallUI";
import { useCall } from "../hooks/useCall";
import { ChatContext } from "../context/ChatContext";
import { AuthContext } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

const Chat = ({ onBack }) => {
  const { data } = useContext(ChatContext);
  const { currentUser } = useContext(AuthContext);
  const [isTyping, setIsTyping] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const call = useCall();

  useEffect(() => {
    if (!data.chatId || !currentUser) return;

    const channel = supabase
      .channel(`typing_${data.chatId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "typing_status",
          filter: `chat_id=eq.${data.chatId}`,
        },
        (payload) => {
          const newData = payload.new;
          if (newData && newData.user_id !== currentUser.id) {
            setIsTyping(newData.is_typing);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      setIsTyping(false);
    };
  }, [data.chatId, currentUser]);

  const handleClearChat = async () => {
    if (!data.chatId) return;
    await supabase.from("messages").delete().eq("chat_id", data.chatId);
    setShowMenu(false);
  };

  return (
    <div className="chat">
      <div className="chatInfo">
        <div className="chatUser">
          {onBack && (
            <button className="backBtn" onClick={onBack}>
              <ArrowLeft size={20} />
            </button>
          )}
          <div className="chatAvatar">
            {data.user?.avatar_url ? (
              <img src={data.user.avatar_url} alt="" />
            ) : (
              <div className="avatarFallback">
                {data.user?.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            {data.user?.is_online && <span className="onlineDot" />}
          </div>
          <div className="chatUserDetails">
            <span className="chatUserName">{data.user?.username}</span>
            <span className="chatUserStatus">
              {isTyping ? (
                <span className="typingIndicator">typing...</span>
              ) : data.user?.is_online ? (
                "Online"
              ) : (
                "Offline"
              )}
            </span>
          </div>
        </div>
        <div className="chatIcons">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="iconBtn"
            onClick={() => call.startCall(false)}
            title="Voice call"
          >
            <Phone size={20} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="iconBtn"
            onClick={() => call.startCall(true)}
            title="Video call"
          >
            <Video size={20} />
          </motion.button>
          <div className="menuWrapper">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="iconBtn"
              onClick={() => setShowMenu(!showMenu)}
            >
              <MoreVertical size={20} />
            </motion.button>
            {showMenu && (
              <motion.div
                className="dropdownMenu"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <button onClick={handleClearChat} className="menuItem danger">
                  <Trash2 size={16} /> Clear messages
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
      <Messages />
      <Input />
      <CallUI
        call={call}
        partnerName={data.user?.username}
        partnerAvatar={data.user?.avatar_url}
      />
    </div>
  );
};

export default Chat;
