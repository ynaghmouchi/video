import "./index.css";
import { Composition } from "remotion";
import { MEyeBusDemo, TOTAL_FRAMES } from "./meyebus/Demo";
import { MEyeBusStory, STORY_FRAMES } from "./meyebus/Story";
import { MoroccoCompositions } from "./morocco-1777/Morocco1777";
import { InternetMinute } from "./internet-minute/InternetMinute";
import { DURATION, FPS } from "./internet-minute/kit";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MoroccoCompositions />
      <Composition
        // « Une minute sur Internet » : motion design + voix off, 45,7 s.
        id="InternetMinute"
        component={InternetMinute}
        durationInFrames={Math.round(DURATION * FPS)}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        // Storytelling version with voice-over subtitles + 3D reveal.
        // Render with: npx remotion render MEyeBusStory --gl=swangle
        id="MEyeBusStory"
        component={MEyeBusStory}
        durationInFrames={STORY_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        // Original product demo.
        id="MEyeBusDemo"
        component={MEyeBusDemo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
