import React from "react";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261005_182346_a590ff3b-72e5-41ce-8f69-a8c823eaecaa.mp4";

export function RiverineBackground({ onVideoReady }) {
  return (
    <div className="rv-bg-root" aria-hidden="true">
      <video
        className="rv-bg-video"
        src={VIDEO_URL}
        autoPlay
        muted
        loop
        playsInline
        onLoadedData={onVideoReady}
      />
      <div className="rv-shade rv-shade-h" />
      <div className="rv-shade rv-shade-v" />
      <div className="rv-shade rv-shade-radial" />
    </div>
  );
}
