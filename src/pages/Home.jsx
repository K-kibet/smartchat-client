import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Chat from "../components/Chat";
import { motion, AnimatePresence } from "framer-motion";

const Home = () => {
  const [mobileView, setMobileView] = useState("sidebar");

  return (
    <div className="home">
      <div className="container">
        <Sidebar onChatSelect={() => setMobileView("chat")} mobileView={mobileView} />
        <AnimatePresence mode="wait">
          {mobileView === "chat" ? (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="chatWrapper"
            >
              <Chat onBack={() => setMobileView("sidebar")} />
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              className="chatPlaceholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="placeholderContent">
                <h2>Select a conversation</h2>
                <p>Choose someone from your contacts to start chatting</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Home;
