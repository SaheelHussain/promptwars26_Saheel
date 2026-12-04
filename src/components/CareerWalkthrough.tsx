import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  Map,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

const SCENE_SECONDS = 10;

const SCENES = [
  {
    title: 'Start with guest access',
    description:
      'Select Continue as Guest to enter without an account. In Discover, set your career stage, interests, experience and weekly hours, then review role recommendations.',
    previewTitle: 'Enter and set your starting point',
    tags: ['Continue as Guest', 'Set your profile', 'Review recommendations'],
    icon: Compass,
  },
  {
    title: 'Try career experiments',
    description:
      'Open Experiments, pick Data, UX, Engineering or Product, and complete its CampusFest work sample. Review feedback, then record enjoyment and what felt difficult.',
    previewTitle: 'Choose a role and do the work',
    tags: ['Four role samples', 'Feedback', 'Enjoyment reflection'],
    icon: BarChart3,
  },
  {
    title: 'Follow your learning plan',
    description:
      'Open Career Map to choose a destination and follow your ordered plan. Open Learn activities for resources and knowledge checks; submit project deliverables to Showcase.',
    previewTitle: 'Learn, practise and build proof',
    tags: ['Career Map', 'Learn & Upskill', 'Build & Showcase'],
    icon: Map,
  },
  {
    title: 'Adapt your roadmap',
    description:
      'Use What if to change your target role, available hours or plan scope. Compare the revised plan with the original to see retained skills and rescheduled work.',
    previewTitle: 'See what changes and what carries forward',
    tags: ['Change role or hours', 'Adjust plan scope', 'Compare plans'],
    icon: Map,
  },
  {
    title: 'Turn evidence into your identity',
    description:
      'In Identity, explore the skill ledger and evidence behind each rating. Generate a profile from completed work, copy it as Markdown, and browse your project showcase.',
    previewTitle: 'Show skills backed by real work',
    tags: ['Skill evidence', 'Markdown profile', 'Project showcase'],
    icon: FolderGit2,
  },
  {
    title: 'Find your next opportunity',
    description:
      'Filter Opportunities by role to explore sprints, internships and jobs. Check matched skills and gaps, practise selection questions, or ask the AI Career Agent for next steps.',
    previewTitle: 'Match your evidence to action',
    tags: ['Opportunities & jobs', 'Selection prep', 'AI Career Agent'],
    icon: Briefcase,
  },
] as const;

const TOTAL_SECONDS = SCENES.length * SCENE_SECONDS;

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const remainingSeconds = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

export const CareerWalkthrough: React.FC = () => {
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const activeSceneIndex = Math.min(Math.floor(currentTime / SCENE_SECONDS), SCENES.length - 1);
  const activeScene = SCENES[activeSceneIndex];
  const SceneIcon = activeScene.icon;

  useEffect(() => {
    setVoiceSupported(
      'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }, []);

  useEffect(() => {
    if (!playing) return;
    const intervalId = window.setInterval(() => {
      setCurrentTime((time) => Math.min(time + 1, TOTAL_SECONDS));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [playing]);

  useEffect(() => {
    if (!playing || !voiceEnabled || !voiceSupported) return;

    window.speechSynthesis.cancel();
    const narration = new SpeechSynthesisUtterance(
      `${activeScene.title}. ${activeScene.description}`
    );
    narration.rate = 1.08;
    const englishVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith('en'));
    if (englishVoice) narration.voice = englishVoice;
    window.speechSynthesis.speak(narration);

    return () => window.speechSynthesis.cancel();
  }, [activeScene.description, activeScene.title, playing, voiceEnabled, voiceSupported]);

  useEffect(() => {
    if (currentTime >= TOTAL_SECONDS) setPlaying(false);
  }, [currentTime]);

  const togglePlayback = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (currentTime >= TOTAL_SECONDS) setCurrentTime(0);
    setPlaying(true);
  };

  const restart = () => {
    setPlaying(false);
    setCurrentTime(0);
  };

  return (
    <section
      aria-labelledby="career-walkthrough-heading"
      className="bg-[#141414] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A0F532]">
          60-second start-to-finish guide
        </p>
        <h2
          id="career-walkthrough-heading"
          className="font-display text-2xl sm:text-3xl uppercase tracking-tight text-white"
        >
          Learn how to use every part of FORK
        </h2>
        <p className="text-sm text-zinc-400">
          Follow the guest path from your first career exploration to a practical plan, portfolio proof and next opportunities.
        </p>
      </div>

      <div className="relative isolate overflow-hidden rounded-2xl border border-white/15 bg-[#090909] min-h-[430px] sm:min-h-[360px] md:min-h-0 md:aspect-video">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_25%,rgba(160,245,50,0.18),transparent_35%),radial-gradient(ellipse_at_15%_85%,rgba(168,85,247,0.16),transparent_40%)]"
        />
        <div
          key={activeSceneIndex}
          className="grid h-full min-h-[430px] grid-cols-1 gap-6 p-5 transition-opacity duration-500 sm:min-h-[360px] sm:p-7 md:min-h-0 md:grid-cols-[1.15fr_0.85fr] md:gap-8 md:p-9"
        >
          <div className="flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-lg tracking-tight text-white">FORK</span>
              <span className="rounded-full border border-[#A0F532]/40 bg-[#A0F532]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#D8FFAD]">
                Illustrative guest demo
              </span>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#A0F532]">
                Chapter 0{activeSceneIndex + 1} · {formatTime(currentTime)} / 01:00
              </p>
              <h3 className="max-w-xl font-display text-3xl uppercase leading-tight tracking-tight text-white sm:text-4xl">
                {activeScene.title}
              </h3>
              <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                {activeScene.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeScene.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-zinc-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-end gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#141414]/90 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0B0B0B] bg-[#A0F532] font-display text-lg text-[#0B0B0B]">
                A
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Guest workspace</p>
                <p className="text-xs text-zinc-400">A practical example from start to finish</p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#101010]/95 p-5 shadow-2xl shadow-black/30">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Inside the workspace
                </span>
                <span className="rounded-full bg-[#A0F532] px-2.5 py-1 text-[10px] font-bold text-[#0B0B0B]">
                  STEP {activeSceneIndex + 1} / 6
                </span>
              </div>
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A0F532] text-[#0B0B0B]">
                <SceneIcon className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="font-display text-xl uppercase leading-tight text-white">
                {activeScene.previewTitle}
              </p>
              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#A0F532] transition-[width] duration-700"
                  style={{ width: `${((activeSceneIndex + 1) / SCENES.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Pause walkthrough' : 'Play walkthrough'}
          className="inline-flex items-center gap-2 rounded-full bg-[#A0F532] px-4 py-2.5 text-xs font-bold text-[#0B0B0B] transition-colors hover:bg-[#b1f952]"
        >
          {playing ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {playing ? 'Pause' : currentTime >= TOTAL_SECONDS ? 'Replay walkthrough' : 'Play walkthrough'}
        </button>
        <button
          type="button"
          onClick={restart}
          aria-label="Restart walkthrough"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/5"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restart
        </button>
        <button
          type="button"
          onClick={() => setVoiceEnabled((enabled) => !enabled)}
          disabled={!voiceSupported}
          aria-pressed={voiceEnabled && voiceSupported}
          aria-label={
            voiceSupported
              ? voiceEnabled
                ? 'Turn narration off'
                : 'Turn narration on'
              : 'Voice narration is not available in this browser'
          }
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {voiceSupported && voiceEnabled ? (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {voiceSupported ? (voiceEnabled ? 'Voice on' : 'Voice off') : 'Captions only'}
        </button>
        <label className="sr-only" htmlFor="career-walkthrough-progress">
          Walkthrough playback position
        </label>
        <input
          id="career-walkthrough-progress"
          type="range"
          min={0}
          max={TOTAL_SECONDS}
          step={1}
          value={currentTime}
          onChange={(event) => {
            setPlaying(false);
            setCurrentTime(Number(event.target.value));
          }}
          className="min-w-[120px] flex-1 accent-[#A0F532]"
        />
        <span className="font-mono text-xs tabular-nums text-zinc-400">
          {formatTime(currentTime)} / 01:00
        </span>
      </div>

      <p className="text-[11px] text-zinc-500">
        Voice uses your browser's built-in speech. Animated illustration, not real-user footage.
      </p>
    </section>
  );
};
