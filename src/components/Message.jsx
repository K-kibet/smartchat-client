import React, { useContext, useEffect, useRef } from "react";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { format } from "date-fns";
import { motion } from "framer-motion";

const Message = ({ message }) => {
  const { currentUser } = useContext(AuthContext);
  const { data } = useContext(ChatContext);
  const ref = useRef();

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
  }, [message]);

  const isOwner = message.sender_id === currentUser?.id;
  const time = message.created_at ? format(new Date(message.created_at), "HH:mm") : "";

  return (
    <motion.div
      ref={ref}
      className={`message ${isOwner ? "owner" : ""}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="messageInfo">
        <div className="messageAvatar">
          {isOwner
            ? currentUser?.user_metadata?.avatar_url || data.user?.avatar_url
              ? <img src={currentUser?.user_metadata?.avatar_url || data.user?.avatar_url} alt="" />
              : <div className="avatarFallback small">{(currentUser?.email || "U")[0].toUpperCase()}</div>
            : data.user?.avatar_url
              ? <img src={data.user.avatar_url} alt="" />
              : <div className="avatarFallback small">{data.user?.username?.[0]?.toUpperCase() || "?"}</div>}
        </div>
      </div>
      <div className="messageContent">
        {message.text && <p>{message.text}</p>}
        {message.image_url && (
          <img src={message.image_url} alt="" className="messageImage" />
        )}
        <span className="messageTime">{time}</span>
      </div>
    </motion.div>
  );
};

export default Message;
