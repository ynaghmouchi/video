import React from "react";
import { AbsoluteFill, Audio, Composition, Folder, interpolate, Sequence, staticFile, Still, useCurrentFrame } from "remotion";
import { DURATION, FPS, OVERLAP, SCENES } from "./lib/time";
import { Scene1 } from "./scenes/Scene1";
import { Scene2 } from "./scenes/Scene2";
import { Scene3 } from "./scenes/Scene3";
import { Scene4 } from "./scenes/Scene4";
import { Scene5 } from "./scenes/Scene5";
import { Scene6 } from "./scenes/Scene6";
import { Scene7 } from "./scenes/Scene7";
import { Subtitles } from "./Subtitles";
import { Thumbnail } from "./Thumbnail";

const ALL = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
const f = (s: number) => Math.round(s * FPS);
const FadeIn: React.FC<{ children: React.ReactNode; on: boolean }> = ({ children, on }) => {
  const k = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: on ? interpolate(k, [0, f(OVERLAP)], [0, 1], { extrapolateRight: "clamp" }) : 1 }}>{children}</AbsoluteFill>;
};
export const Morocco1777: React.FC<{ subtitles: boolean; audio: boolean }> = ({ subtitles, audio }) => (
  <AbsoluteFill style={{ background: "#05060a" }}>
    {ALL.map((S, i) => {
      const { start, end } = SCENES[i];
      const from = f(start), to = f(end + (i < 6 ? OVERLAP : 0));
      return <Sequence key={i} from={from} durationInFrames={to - from} name={`Scène ${i + 1}`}><FadeIn on={i > 0}><S /></FadeIn></Sequence>;
    })}
    {subtitles && <Subtitles />}
    {audio && <Audio src={staticFile("morocco-1777/voix.wav")} />}
    {audio && <Audio src={staticFile("morocco-1777/bruitages.wav")} />}
  </AbsoluteFill>
);
export const MoroccoCompositions: React.FC = () => (
  <Folder name="Morocco-1777">
    <Composition id="Morocco1777" component={Morocco1777} defaultProps={{ subtitles: true, audio: true }} durationInFrames={f(DURATION)} fps={FPS} width={1080} height={1920} />
    {ALL.map((S, i) => <Composition key={i} id={`Morocco1777-Scene${i + 1}`} component={S} durationInFrames={f(SCENES[i].dur)} fps={FPS} width={1080} height={1920} />)}
    <Still id="Morocco1777-Miniature" component={Thumbnail} width={1080} height={1920} />
  </Folder>
);
