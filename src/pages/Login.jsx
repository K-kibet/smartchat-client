import React, { useState } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { MessageCircle, Mail, Lock, Eye, EyeOff, Loader as Loader2 } from "lucide-react";
import { motion } from "framer-motion";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setErr(error.message);
      setLoading(false);
    } else {
      navigate("/");
    }
  };

  return (
    <div className="authPage">
      <div className="authBackground">
        <div className="blob blob1" />
        <div className="blob blob2" />
        <div className="blob blob3" />
      </div>
      <motion.div
        className="authCard"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="authHeader">
          <div className="authLogo">
            <MessageCircle size={32} strokeWidth={2.5} />
          </div>
          <h1>SmartChat</h1>
          <p>Welcome back. Sign in to continue.</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="inputGroup">
            <Mail size={18} className="inputIcon" />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="inputGroup">
            <Lock size={18} className="inputIcon" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="passwordToggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {err && <div className="authError">{err}</div>}
          <motion.button
            type="submit"
            className="authButton"
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
          >
            {loading ? <Loader2 size={20} className="spin" /> : "Sign In"}
          </motion.button>
        </form>
        <p className="authFooter">
          Don't have an account?{" "}
          <NavLink to="/register">Create one</NavLink>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
