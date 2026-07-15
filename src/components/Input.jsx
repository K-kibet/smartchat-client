import React, { useContext, useState, useRef } from "react";
import { Send, Image as ImageIcon, Smile, X } from "lucide-react";
import { motion } from "framer-motion";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";
import { supabase } from "../lib/supabase";

const EMOJIS = ["😀", "😂", "😍", "🥰", "😎", "🤔", "😢", "😭", "😡", "👍", "👎", "❤️", "🔥", "🎉", "👏", "🙏", "💯", "✅", "⭐", "🚀"];

const Input = () => {
  const [text, setText] = useState("");
  const [img, setImg] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [sending, setSending] = useState(false);
  const typingTimer = useRef(null);
  const fileInputRef = useRef(null);

  const { currentUser } = useContext(AuthContext);
  const { data } = useContext(ChatContext);

  const setTypingStatus = async (isTyping) => {
    if (!data.chatId || !currentUser) return;
    await supabase
      .from("typing_status")
      .upsert(
        {
          chat_id: data.chatId,
          user_id: currentUser.id,
          is_typing: isTyping,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "chat_id,user_id" }
      );
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    setTypingStatus(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTypingStatus(false), 2000);
  };

  const handleImgChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImg(file);
      const reader = new FileReader();
      reader.onload = () => setImgPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImg(null);
    setImgPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!text.trim() && !img) return;
    if (!data.chatId || !currentUser) return;

    setSending(true);
    setTypingStatus(false);

    let imageUrl = null;

    if (img) {
      const fileName = `${data.chatId}/${currentUser.id}_${Date.now()}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("chat-images")
        .upload(fileName, img);

      if (!uploadError && uploadData) {
        const { data: urlData } = supabase.storage
          .from("chat-images")
          .getPublicUrl(fileName);
        imageUrl = urlData.publicUrl;
      } else {
        const reader = new FileReader();
        reader.readAsDataURL(img);
        await new Promise((resolve) => {
          reader.onload = () => {
            imageUrl = reader.result;
            resolve();
          };
        });
      }
    }

    await supabase.from("messages").insert({
      chat_id: data.chatId,
      sender_id: currentUser.id,
      text: text.trim() || null,
      image_url: imageUrl,
    });

    setText("");
    setImg(null);
    setImgPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setSending(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const addEmoji = (emoji) => {
    setText((prev) => prev + emoji);
    setShowEmojis(false);
  };

  return (
    <div className="input">
      {imgPreview && (
        <div className="imagePreview">
          <img src={imgPreview} alt="preview" />
          <button onClick={removeImage} className="removeImage">
            <X size={16} />
          </button>
        </div>
      )}
      {showEmojis && (
        <motion.div
          className="emojiPicker"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {EMOJIS.map((emoji) => (
            <button key={emoji} onClick={() => addEmoji(emoji)} className="emojiBtn">
              {emoji}
            </button>
          ))}
        </motion.div>
      )}
      <div className="inputRow">
        <button className="inputBtn" onClick={() => setShowEmojis(!showEmojis)}>
          <Smile size={22} />
        </button>
        <button className="inputBtn" onClick={() => fileInputRef.current?.click()}>
          <ImageIcon size={22} />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          accept="image/*"
          onChange={handleImgChange}
        />
        <input
          type="text"
          placeholder="Type a message..."
          onChange={handleTyping}
          onKeyDown={handleKey}
          value={text}
        />
        <motion.button
          className="sendBtn"
          onClick={handleSend}
          disabled={sending || (!text.trim() && !img)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
        >
          <Send size={20} />
        </motion.button>
      </div>
    </div>
  );
};

export default Input;
