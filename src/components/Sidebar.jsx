import React from "react";
import Navbar from "./Navbar";
import Search from "./Search";
import Chats from "./Chats";

const Sidebar = ({ onChatSelect, mobileView }) => {
  return (
    <div className={`sidebar ${mobileView === "chat" ? "hidden" : ""}`}>
      <Navbar />
      <Search onChatSelect={onChatSelect} />
      <Chats onChatSelect={onChatSelect} />
    </div>
  );
};

export default Sidebar;
