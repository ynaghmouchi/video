import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, cue, H, inOut, p } from "./kit";
import { Bytes, Carry, Dial, Film, People, Search } from "./scenes";

/** Volet circulaire : la couleur de la scène suivante naît du centre de la précédente. */
const Wipe: React.FC<{ t: number; at: number; until: number; y: number; bg: string; children: React.ReactNode }> = ({
  t, at, until, y, bg, children,
}) => {
  if (t < at || t > until) return null;
  const k = at < 0 ? 1 : p(t, at, 0.75, inOut);
  return (
    <AbsoluteFill style={{ background: bg, clipPath: k < 1 ? `circle(${k * 1250}px at 540px ${y}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
};

export const InternetMinute: React.FC = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const at = (k: "2a" | "3a" | "4a" | "5a") => cue[k].s - 0.62;
  const pan = p(t, cue["6a"].s - 0.65, 0.9, inOut);
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Audio src={staticFile("internet-minute/mix.wav")} />
      <Wipe t={t} at={-1} until={at("2a") + 0.8} y={0} bg={C.cream}><Dial t={t} /></Wipe>
      <Wipe t={t} at={at("2a")} until={at("3a") + 0.8} y={900} bg={C.red}><Search t={t} /></Wipe>
      <Wipe t={t} at={at("3a")} until={at("4a") + 0.8} y={800} bg={C.blue}><Film t={t} /></Wipe>
      <Wipe t={t} at={at("4a")} until={at("5a") + 0.8} y={805} bg={C.yellow}><Carry t={t} /></Wipe>
      <Wipe t={t} at={at("5a")} until={99} y={760} bg={C.ink}>
        {pan < 1 && <AbsoluteFill style={{ transform: `translateY(${-pan * H}px)` }}><Bytes t={t} /></AbsoluteFill>}
        {pan > 0 && <AbsoluteFill style={{ transform: `translateY(${(1 - pan) * H}px)` }}><People t={t} /></AbsoluteFill>}
      </Wipe>
    </AbsoluteFill>
  );
};
