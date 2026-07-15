import React, { useContext } from "react";
import { LogOut, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { AuthContext } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

const Navbar = () => {
  const { currentUser, profile } = useContext(AuthContext);

  const handleLogout = async () => {
    if (currentUser) {
      await supabase
        .from("profiles")
        .update({ is_online: false, last_seen: new Date().toISOString() })
        .eq("id", currentUser.id);
    }
    await supabase.auth.signOut();
  };

  return (
    <div className="navbar">
      <div className="navLogo">
        <MessageCircle size={22} strokeWidth={2.5} />
        <span>SmartChat</span>
      </div>
      <div className="navUser">
        <div className="navUserInfo">
          <span className="navUserName">{profile?.username || "User"}</span>
        </div>
        <div className="navAvatar">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="avatar" />
          ) : (
            <div className="avatarFallback">
              {(profile?.username || "U")[0].toUpperCase()}
            </div>
          )}
          <span className="onlineDot" />
        </div>
        <motion.button
          className="logoutBtn"
          onClick={handleLogout}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="Logout"
        >
          <LogOut size={18} />
        </motion.button>
      </div>
    </div>
  );
};

export default Navbar;
