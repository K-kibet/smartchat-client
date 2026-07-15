import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
} from "lucide-react";

const formatDuration = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

const CallUI = ({ call, partnerName, partnerAvatar }) => {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  useEffect(() => {
    if (localVideoRef.current && call.localStream) {
      localVideoRef.current.srcObject = call.localStream;
    }
  }, [call.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && call.remoteStream) {
      remoteVideoRef.current.srcObject = call.remoteStream;
    }
  }, [call.remoteStream]);

  const handleMute = () => {
    const enabled = call.toggleMute();
    setMuted(!enabled);
  };

  const handleVideoToggle = () => {
    const enabled = call.toggleVideo();
    setVideoOff(!enabled);
  };

  const { callState, isVideo, callDuration } = call;

  if (callState === "idle" && !call.incomingCall) return null;

  // Incoming call modal
  if (call.incomingCall && callState === "idle") {
    return (
      <motion.div
        className="callOverlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="callModal"
          initial={{ scale: 0.8, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        >
          <div className="callModalAvatar">
            {partnerAvatar ? (
              <img src={partnerAvatar} alt="" />
            ) : (
              <div className="avatarFallback large">
                {(partnerName || "U")[0].toUpperCase()}
              </div>
            )}
          </div>
          <h3>{partnerName || "Unknown"}</h3>
          <p>Incoming {call.incomingCall.video ? "video" : "voice"} call...</p>
          <div className="callModalActions">
            <motion.button
              className="callActionBtn accept"
              onClick={() => call.acceptCall(call.incomingCall)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <Phone size={24} />
            </motion.button>
            <motion.button
              className="callActionBtn reject"
              onClick={call.rejectCall}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <PhoneOff size={24} />
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // Calling / On-call / Ended
  return (
    <motion.div
      className="callOverlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className={`callContainer ${isVideo ? "video" : "voice"}`}>
        {isVideo && (
          <>
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="remoteVideo"
            />
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="localVideo"
            />
          </>
        )}

        {!isVideo && (
          <div className="voiceCallVisual">
            <motion.div
              className="voiceAvatar"
              animate={{
                scale: callState === "on-call" ? [1, 1.05, 1] : 1,
              }}
              transition={{
                duration: 2,
                repeat: callState === "on-call" ? Infinity : 0,
                ease: "easeInOut",
              }}
            >
              {partnerAvatar ? (
                <img src={partnerAvatar} alt="" />
              ) : (
                <div className="avatarFallback large">
                  {(partnerName || "U")[0].toUpperCase()}
                </div>
              )}
            </motion.div>
            <h3>{partnerName || "Unknown"}</h3>
            <p>
              {callState === "calling" ? "Calling..." : formatDuration(callDuration)}
            </p>
          </div>
        )}

        {isVideo && callState === "calling" && (
          <div className="videoCallOverlay">
            <div className="videoCallInfo">
              <h3>{partnerName || "Unknown"}</h3>
              <p>Calling...</p>
            </div>
          </div>
        )}

        {isVideo && callState === "on-call" && (
          <div className="videoCallDuration">
            {formatDuration(callDuration)}
          </div>
        )}

        {call.error && <div className="callError">{call.error}</div>}

        <div className="callControls">
          <motion.button
            className="controlBtn"
            onClick={handleMute}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            title={muted ? "Unmute" : "Mute"}
          >
            {muted ? <MicOff size={22} /> : <Mic size={22} />}
          </motion.button>

          {isVideo && (
            <motion.button
              className="controlBtn"
              onClick={handleVideoToggle}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              title={videoOff ? "Turn on camera" : "Turn off camera"}
            >
              {videoOff ? <VideoOff size={22} /> : <Video size={22} />}
            </motion.button>
          )}

          <motion.button
            className="controlBtn endCall"
            onClick={call.endCall}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            title="End call"
          >
            <PhoneOff size={22} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default CallUI;
