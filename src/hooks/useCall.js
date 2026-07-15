import { useContext, useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { AuthContext } from "../context/AuthContext";
import { ChatContext } from "../context/ChatContext";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
  ],
};

export const useCall = () => {
  const { currentUser } = useContext(AuthContext);
  const { data } = useContext(ChatContext);
  const [callState, setCallState] = useState("idle");
  const [isVideo, setIsVideo] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [error, setError] = useState(null);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const channelRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const durationTimerRef = useRef(null);
  const callPartnerRef = useRef(null);
  const endCallRef = useRef(null);

  const cleanup = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setCallState("idle");
    setIncomingCall(null);
    setCallDuration(0);
    pendingCandidatesRef.current = [];
    callPartnerRef.current = null;
  }, []);

  const sendSignal = useCallback(async (type, payload, targetId) => {
    if (!data.chatId || !currentUser) return;
    await supabase.from("call_signals").insert({
      chat_id: data.chatId,
      caller_id: currentUser.id,
      callee_id: targetId,
      type,
      payload: payload || null,
    });
  }, [data.chatId, currentUser]);

  const startDurationTimer = useCallback(() => {
    setCallDuration(0);
    durationTimerRef.current = setInterval(() => {
      setCallDuration((d) => d + 1);
    }, 1000);
  }, []);

  const setupPeerConnection = useCallback((targetId, isInitiator) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;
    setRemoteStream(remoteStream);

    pc.ontrack = (event) => {
      event.streams[0].getTracks().forEach((track) => {
        remoteStream.addTrack(track);
      });
      setRemoteStream(new MediaStream(remoteStream));
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal("ice-candidate", event.candidate.toJSON(), targetId);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        setTimeout(() => {
          if (pcRef.current === pc && (pc.connectionState === "disconnected" || pc.connectionState === "failed")) {
            if (endCallRef.current) endCallRef.current();
          }
        }, 3000);
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    return pc;
  }, [sendSignal]);

  const startCall = useCallback(async (video) => {
    if (!data.chatId || !currentUser || !data.user?.id) return;
    setError(null);
    setIsVideo(video);
    callPartnerRef.current = data.user;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { width: 1280, height: 720 } : false,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCallState("calling");

      await sendSignal("call-request", { video, username: currentUser.username || "User" }, data.user.id);

      const pc = setupPeerConnection(data.user.id, true);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal("offer", { sdp: offer }, data.user.id);
    } catch (err) {
      setError(err.message || "Failed to access camera/microphone");
      cleanup();
    }
  }, [data, currentUser, sendSignal, setupPeerConnection, cleanup]);

  const acceptCall = useCallback(async (callInfo) => {
    if (!currentUser || !data.chatId) return;
    setError(null);
    setIsVideo(callInfo.video);
    callPartnerRef.current = { id: callInfo.callerId, username: callInfo.callerName };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callInfo.video ? { width: 1280, height: 720 } : false,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      setCallState("on-call");
      setIncomingCall(null);
      startDurationTimer();

      const pc = setupPeerConnection(callInfo.callerId, false);

      if (callInfo.offer) {
        await pc.setRemoteDescription(new RTCSessionDescription(callInfo.offer));
        for (const candidate of pendingCandidatesRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendSignal("answer", { sdp: answer }, callInfo.callerId);
      }
    } catch (err) {
      setError(err.message || "Failed to access camera/microphone");
      cleanup();
    }
  }, [currentUser, data.chatId, sendSignal, setupPeerConnection, startDurationTimer, cleanup]);

  const rejectCall = useCallback(async () => {
    if (incomingCall) {
      await sendSignal("call-reject", {}, incomingCall.callerId);
    }
    setIncomingCall(null);
    cleanup();
  }, [incomingCall, sendSignal, cleanup]);

  const endCall = useCallback(async () => {
    if (callPartnerRef.current) {
      await sendSignal("call-end", {}, callPartnerRef.current.id);
    }
    cleanup();
  }, [sendSignal, cleanup]);

  endCallRef.current = endCall;

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return true;
  }, []);

  const toggleVideo = useCallback(() => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return false;
  }, []);

  useEffect(() => {
    if (!data.chatId || !currentUser) return;

    const channel = supabase
      .channel(`calls_${data.chatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "call_signals",
          filter: `chat_id=eq.${data.chatId}`,
        },
        async (payload) => {
          const signal = payload.new;
          if (signal.callee_id !== currentUser.id && signal.caller_id !== currentUser.id) return;

          if (signal.type === "call-request" && signal.callee_id === currentUser.id) {
            setIncomingCall({
              callerId: signal.caller_id,
              callerName: signal.payload?.username || "User",
              video: signal.payload?.video || false,
              offer: null,
            });
          } else if (signal.type === "offer" && signal.callee_id === currentUser.id) {
            setIncomingCall((prev) => prev ? { ...prev, offer: signal.payload?.sdp } : {
              callerId: signal.caller_id,
              callerName: "User",
              video: false,
              offer: signal.payload?.sdp,
            });
          } else if (signal.type === "answer" && signal.caller_id === currentUser.id) {
            if (pcRef.current && signal.payload?.sdp) {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.payload.sdp));
              setCallState("on-call");
              startDurationTimer();
            }
          } else if (signal.type === "ice-candidate") {
            if (pcRef.current && signal.payload) {
              if (pcRef.current.remoteDescription) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(signal.payload));
              } else {
                pendingCandidatesRef.current.push(signal.payload);
              }
            }
          } else if (signal.type === "call-reject") {
            setError("Call rejected");
            cleanup();
          } else if (signal.type === "call-end") {
            cleanup();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.chatId, currentUser]);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return {
    callState,
    isVideo,
    remoteStream,
    localStream,
    incomingCall,
    callDuration,
    error,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
  };
};
