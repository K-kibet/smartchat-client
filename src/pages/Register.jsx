import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { MessageCircle, User, Mail, Lock, Eye, EyeOff, Loader as Loader2, Camera } from "lucide-react";
import { motion } from "framer-motion";

const Register = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAvatar = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setAvatarUrl(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error("Registration failed");

      const { error: profileError } = await supabase.from("profiles").insert({
        id: data.user.id,
        username,
        avatar_url: avatarUrl,
      });

      if (profileError) {
        await supabase
          .from("profiles")
          .update({ username, avatar_url: avatarUrl })
          .eq("id", data.user.id);
      }

      navigate("/");
    } catch (err) {
      setErr(err.message);
      setLoading(false);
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
          <p>Create your account and start chatting.</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="avatarUpload">
            <div className="avatarPreview">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" />
              ) : (
                <Camera size={28} />
              )}
            </div>
            <input type="file" id="avatar" accept="image/*" onChange={handleAvatar} hidden />
            <label htmlFor="avatar" className="avatarLabel">Add avatar</label>
          </div>
          <div className="inputGroup">
            <User size={18} className="inputIcon" />
            <input
              type="text"
              placeholder="Display name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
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
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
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
            {loading ? <Loader2 size={20} className="spin" /> : "Create Account"}
          </motion.button>
        </form>
        <p className="authFooter">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
