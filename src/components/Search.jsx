import React, { useContext, useState } from "react";
import { Search as SearchIcon, X, UserPlus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../lib/supabase";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";

const Search = ({ onChatSelect }) => {
  const [username, setUsername] = useState("");
  const [user, setUser] = useState(null);
  const [err, setErr] = useState(false);
  const [loading, setLoading] = useState(false);

  const { currentUser } = useContext(AuthContext);
  const { dispatch } = useContext(ChatContext);

  const handleSearch = async () => {
    if (!username.trim()) return;
    setLoading(true);
    setErr(false);
    setUser(null);

    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, avatar_url, is_online, last_seen")
      .ilike("username", `%${username.trim()}%`)
      .neq("id", currentUser.id)
      .limit(5);

    setLoading(false);

    if (error || !data || data.length === 0) {
      setErr(true);
      return;
    }

    setUser(data);
  };

  const handleKey = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const handleSelect = async (u) => {
    if (!u || !currentUser) return;

    const meId = currentUser.id;
    const otherId = u.id;
    const chatId = meId < otherId ? meId + otherId : otherId + meId;

    const { data: existing } = await supabase
      .from("chat_members")
      .select("chat_id")
      .eq("chat_id", chatId)
      .eq("user_id", meId)
      .maybeSingle();

    if (!existing) {
      await supabase.from("chats").insert({ id: chatId, created_by: meId });
      await supabase.from("chat_members").insert([
        { chat_id: chatId, user_id: meId },
        { chat_id: chatId, user_id: otherId },
      ]);
    }

    dispatch({
      type: "CHANGE_USER",
      payload: { ...u, chatId },
    });

    setUser(null);
    setUsername("");
    onChatSelect && onChatSelect();
  };

  return (
    <div className="search">
      <div className="searchForm">
        <SearchIcon size={18} className="searchIcon" />
        <input
          type="text"
          placeholder="Search for users..."
          onKeyDown={handleKey}
          onChange={(e) => setUsername(e.target.value)}
          value={username}
        />
        {username && (
          <button className="searchClear" onClick={() => { setUsername(""); setUser(null); setErr(false); }}>
            <X size={16} />
          </button>
        )}
      </div>
      {loading && <div className="searchLoading">Searching...</div>}
      {err && <div className="searchError">No users found</div>}
      <AnimatePresence>
        {user && user.length > 0 && (
          <motion.div
            className="searchResults"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            {user.map((u) => (
              <motion.div
                key={u.id}
                className="userChat"
                onClick={() => handleSelect(u)}
                whileHover={{ x: 4 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <div className="chatAvatar">
                  {u.avatar_url ? (
                    <img src={u.avatar_url} alt="" />
                  ) : (
                    <div className="avatarFallback">{u.username[0].toUpperCase()}</div>
                  )}
                  {u.is_online && <span className="onlineDot" />}
                </div>
                <div className="userChatInfo">
                  <span>{u.username}</span>
                  <p>{u.is_online ? "Online" : "Offline"}</p>
                </div>
                <UserPlus size={16} className="addIcon" />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Search;
