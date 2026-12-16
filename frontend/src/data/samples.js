export const SAMPLE_REVIEWS = [
  {
    id: "pos-classic",
    label: "Rave Review",
    trueLabel: 1,
    text: "An absolute triumph of cinema. The pacing never falters, the performances are deeply moving, and the cinematography lingers in your mind long after the credits roll.",
  },
  {
    id: "neg-classic",
    label: "Harsh Critique",
    trueLabel: 0,
    text: "Painfully dull from start to finish. Predictable dialogue, lifeless acting, and two hours of plot holes that even a decent soundtrack couldn't rescue.",
  },
  {
    id: "pos-nuanced",
    label: "Nuanced Positive",
    trueLabel: 1,
    text: "I expected another tired sequel and nearly skipped it, yet despite a slow opening ten minutes, the film turns into one of the smartest, warmest surprises of the year.",
  },
  {
    id: "neg-sarcastic",
    label: "Subtle Negative",
    trueLabel: 0,
    text: "If your idea of great entertainment is watching wooden characters explain obvious plot twists for 130 minutes, this masterpiece of boredom is right up your alley.",
  },
];

export const BATCH_BENCHMARK_PRESET = [
  {
    text: "Brilliant direction, heartfelt performances, and an unforgettable ending that earned every tear.",
    true_label: 1,
  },
  {
    text: "A tedious, poorly edited mess with zero emotional payoff and laughable dialogue.",
    true_label: 0,
  },
  {
    text: "Not without flaws in the second act, but the lead actor elevates every scene into something truly special.",
    true_label: 1,
  },
  {
    text: "I wanted to like it because I love the cast, unfortunately the script feels AI-generated and completely hollow.",
    true_label: 0,
  },
  {
    text: "Tightly wound thriller that refuses to let go. Easily one of the best films I have seen this decade.",
    true_label: 1,
  },
  {
    text: "Waste of a fantastic premise. Terrible pacing, flat humor, and an ending that makes no sense whatsoever.",
    true_label: 0,
  },
];
