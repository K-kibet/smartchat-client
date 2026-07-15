import { createContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const AuthContext = createContext();

export const AuthContextProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (user) => {
    if (!user) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    setProfile(data);
  };

  const updatePresence = async (user, isOnline) => {
    if (!user) return;
    await supabase
      .from("profiles")
      .update({ is_online: isOnline, last_seen: new Date().toISOString() })
      .eq("id", user.id);
  };

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!mounted) return;
      if (session?.user) {
        setCurrentUser(session.user);
        await fetchProfile(session.user);
        await updatePresence(session.user, true);
      }
      setLoading(false);
    };

    init();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          setCurrentUser(session?.user ?? null);
          if (session?.user) {
            (async () => {
              await fetchProfile(session.user);
              await updatePresence(session.user, true);
            })();
          }
        } else if (event === "SIGNED_OUT") {
          if (currentUser) await updatePresence(currentUser, false);
          setCurrentUser(null);
          setProfile(null);
        }
      }
    );

    const handleBeforeUnload = () => {
      if (currentUser) updatePresence(currentUser, false);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshProfile = async () => {
    if (currentUser) await fetchProfile(currentUser);
  };

  return (
    <AuthContext.Provider value={{ currentUser, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
