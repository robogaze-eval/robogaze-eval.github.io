/* RoboGazeBench leaderboard data.
   Every number is copied from the revised submission (main results table, the
   table of every method compared, the slice table and the per-dimension table).
   To add a release, append an object to RG_LB.versions (newest first); the page
   shows a version switch as soon as there is more than one.

   Units: f1, f1iou are percentages (0-100); miou, clean, sevr are fractions (0-1).
   A missing value is simply left out of the object. */
window.RG_LB = {
  versions: [{
    id: 'v1',
    label: 'v1.0',
    date: 'ICLR 2027 paper (Nov 2026 revision)',
    note: 'All 914 clips of RoboGazeBench, as reported in the ICLR 2027 paper.',

    backbones: [
      { id: 'gemini-pro',   name: 'Gemini 3.1 Pro',        access: 'proprietary', size: null },
      { id: 'gpt',          name: 'GPT-5.5',               access: 'proprietary', size: null },
      { id: 'claude',       name: 'Claude Sonnet 4.6',     access: 'proprietary', size: null },
      { id: 'gemini-flash', name: 'Gemini 3.1 Flash-Lite', access: 'proprietary', size: null },
      { id: 'gemma',        name: 'Gemma4-31B',            access: 'open',        size: '31B' },
      { id: 'qwen',         name: 'Qwen3.6-35B',           access: 'open',        size: '35B' },
      { id: 'internvl',     name: 'InternVL3.5-38B',       access: 'open',        size: '38B' },
      { id: 'llava',        name: 'LLaVA-OV-2-8B',         access: 'open',        size: '8B' }
    ],

    methods: [
      { id: 'vanilla', name: 'Vanilla',              short: 'Vanilla',   kind: 'prompt',  desc: 'One call given the task instruction. No reasoning prefix, no verification.' },
      { id: 'cot',     name: 'CoT prompting',        short: 'CoT',       kind: 'prompt',  desc: 'One call given the task instruction, with a reasoning prefix. No verification.' },
      { id: 'b1',      name: 'Full-context call',    short: 'Full ctx',  kind: 'control', desc: 'One call given everything RoboGaze is told: schema, severity rubric, initial scene and admissible normal behaviour.' },
      { id: 'b2',      name: 'Self-consistency (N=9)', short: 'Self-cons.', kind: 'control', desc: 'The full-context call sampled nine times; only events supported by at least five samples are kept.' },
      { id: 'b3',      name: 'Propose-and-verify',   short: 'Prop.+ver.', kind: 'control', desc: 'The full context, then a generic critic verifies each proposed failure. No subtasks or specialists.' },
      { id: 'b4a',     name: 'GLiDE',                short: 'GLiDE',     kind: 'control', desc: 'The published agentic event detector (memory, scanner, debate, frame re-inspection, temporal zoom), given the task and initial scene.' },
      { id: 'gplus',   name: 'GLiDE+',               short: 'GLiDE+',    kind: 'control', desc: 'GLiDE given the RoboGaze schema and severity rubric. The strongest control.' },
      { id: 'b5',      name: 'RoboGaze w/o critic',  short: 'RG w/o critic', kind: 'ours', desc: 'Routed specialists without the evidence critic, so nothing they report is verified.' },
      { id: 'rg',      name: 'RoboGaze',             short: 'RoboGaze',  kind: 'ours',    desc: 'Grounds the task and scene, routes each subtask to dimension specialists over re-inspected windows, then an evidence critic verifies and merges their findings.' }
    ],

    metrics: [
      { id: 'f1',    name: 'Description F1', short: 'F1',     unit: 'pct',  desc: 'Do the reported failures match the reference events? Precision and recall over matched events.' },
      { id: 'miou',  name: 'Temporal mIoU',  short: 'mIoU',   unit: 'frac', desc: 'When: mean temporal overlap of matched spans.' },
      { id: 'f1iou', name: 'F1 × IoU',       short: 'F1×IoU', unit: 'pct',  desc: 'What and when at once: each match credited by its similarity times its temporal IoU.' },
      { id: 'clean', name: 'Clean accuracy', short: 'Clean',  unit: 'frac', desc: 'Share of the 210 failure-free clips given an empty report (human agreement: failure-free clips of the gold subset).' },
      { id: 'sevr',  name: 'Severe-event recall', short: 'Sev-R', unit: 'frac', desc: 'Share of severity-4/5 reference events recovered, misses included.' }
    ],

    /* Human agreement: senior annotators against each other, 180-clip gold subset. */
    human: { f1: 74.6, miou: .69, f1iou: 52.2, clean: .93 },

    /* Evaluator results on all 914 clips: [method, backbone, {metrics}, {cost}] */
    results: [
      ['cot',   'gemini-pro',   { f1: 30.2, miou: .41, f1iou: 12.9, clean: .19 }],
      ['gplus', 'gemini-pro',   { f1: 54.1, miou: .53, f1iou: 30.1, clean: .74 }],
      ['rg',    'gemini-pro',   { f1: 66.4, miou: .63, f1iou: 42.4, clean: .91 }],
      ['cot',   'gpt',          { f1: 28.6, miou: .40, f1iou: 12.0, clean: .16 }],
      ['gplus', 'gpt',          { f1: 52.0, miou: .52, f1iou: 28.4, clean: .72 }],
      ['rg',    'gpt',          { f1: 64.1, miou: .62, f1iou: 40.3, clean: .89 }],
      ['cot',   'claude',       { f1: 25.7, miou: .39, f1iou: 10.5, clean: .18 }],
      ['gplus', 'claude',       { f1: 48.4, miou: .50, f1iou: 25.6, clean: .70 }],
      ['rg',    'claude',       { f1: 60.2, miou: .60, f1iou: 36.7, clean: .88 }],
      ['cot',   'gemini-flash', { f1: 24.1, miou: .38, f1iou:  9.6, clean: .14 }],
      ['gplus', 'gemini-flash', { f1: 46.3, miou: .49, f1iou: 23.7, clean: .67 }],
      ['rg',    'gemini-flash', { f1: 57.8, miou: .58, f1iou: 34.1, clean: .85 }],
      ['cot',   'gemma',        { f1: 21.8, miou: .36, f1iou:  8.2, clean: .11, sevr: .68 }, { s: 27,  usd: .036, req: 1.0, frames: 30 }],
      ['gplus', 'gemma',        { f1: 45.9, miou: .51, f1iou: 24.8, clean: .69, sevr: .86 }, { s: 156, usd: .208, req: 12.5, frames: 48 }],
      ['rg',    'gemma',        { f1: 57.3, miou: .62, f1iou: 36.1, clean: .86, sevr: .91 }, { s: 152, usd: .202, req: 16.9, frames: 88 }],
      ['cot',   'qwen',         { f1: 20.6, miou: .35, f1iou:  7.6, clean: .21 }],
      ['gplus', 'qwen',         { f1: 43.1, miou: .47, f1iou: 21.6, clean: .66 }],
      ['rg',    'qwen',         { f1: 53.9, miou: .57, f1iou: 31.3, clean: .84 }],
      ['cot',   'internvl',     { f1: 19.2, miou: .34, f1iou:  6.8, clean: .12 }],
      ['gplus', 'internvl',     { f1: 40.2, miou: .45, f1iou: 19.0, clean: .63 }],
      ['rg',    'internvl',     { f1: 50.6, miou: .55, f1iou: 28.4, clean: .81 }],
      ['cot',   'llava',        { f1: 17.9, miou: .32, f1iou:  6.0, clean: .23 }],
      ['gplus', 'llava',        { f1: 38.0, miou: .43, f1iou: 17.2, clean: .60 }],
      ['rg',    'llava',        { f1: 48.1, miou: .52, f1iou: 25.6, clean: .79 }],

      /* Every method compared: Gemma4-31B (local, 4×L40) and Gemini 3.1 Pro */
      ['vanilla', 'gemma',      { f1: 16.4, f1iou:  5.1, clean: .04, sevr: .61 }, { s: 21,  usd: .028, req: 1.0, frames: 30 }],
      ['b1',      'gemma',      { f1: 39.3, f1iou: 20.4, clean: .58, sevr: .79 }, { s: 62,  usd: .083, req: 1.0, frames: 30 }],
      ['b2',      'gemma',      { f1: 43.4, f1iou: 22.9, clean: .64, sevr: .83 }, { s: 168, usd: .224, req: 9.0, frames: 30 }],
      ['b3',      'gemma',      { f1: 42.1, f1iou: 22.1, clean: .66, sevr: .81 }, { s: 149, usd: .199 }],
      ['b4a',     'gemma',      { f1: 43.6, f1iou: 23.2, clean: .65, sevr: .84 }, { s: 141, usd: .188 }],
      ['b5',      'gemma',      { f1: 44.1, f1iou: 23.4, clean: .21, sevr: .94 }, { s: 118, usd: .157, req: 15.1 }],
      ['vanilla', 'gemini-pro', { f1: 24.1, f1iou:  9.2, clean: .09 }],
      ['b1',      'gemini-pro', { f1: 47.9, f1iou: 26.1, clean: .66 }],
      ['b2',      'gemini-pro', { f1: 51.6, f1iou: 28.8, clean: .71 }],
      ['b3',      'gemini-pro', { f1: 50.2, f1iou: 27.9, clean: .72 }],
      ['b4a',     'gemini-pro', { f1: 51.8, f1iou: 29.0, clean: .71 }],
      ['b5',      'gemini-pro', { f1: 52.6, f1iou: 28.6, clean: .29 }]
    ],

    /* Description F1 by slice, mean of the eight backbones.
       gain: paired RoboGaze − GLiDE+ difference with its 95% bootstrap interval. */
    axes: [
      { id: 'generator', name: 'Generator', slices: [
        { id: 'cosmos',    name: 'Cosmos-Predict2.5', n: 254, cot: 25.8, gplus: 49.4, rg: 59.2, gain: [9.8, 8.0, 11.6] },
        { id: 'dreamgen',  name: 'DreamGen',          n: 250, cot: 24.1, gplus: 46.7, rg: 58.0, gain: [11.3, 9.3, 13.3] },
        { id: 'dreamdojo', name: 'DreamDojo',         n: 250, cot: 22.8, gplus: 44.8, rg: 56.7, gain: [11.9, 9.8, 14.0] },
        { id: 'wan',       name: 'Wan 2.2',           n: 80,  cot: 20.6, gplus: 41.6, rg: 54.0, gain: [12.4, 7.7, 17.1], heldout: true },
        { id: 'veo',       name: 'Veo',               n: 80,  cot: 19.9, gplus: 40.4, rg: 53.4, gain: [13.0, 8.1, 17.9], heldout: true }
      ]},
      { id: 'embodiment', name: 'Embodiment', slices: [
        { id: 'humanoid', name: 'Humanoid',   n: 414, cot: 24.3, gplus: 47.3, rg: 58.2, gain: [10.9, 9.3, 12.5] },
        { id: 'bimanual', name: 'Bimanual',   n: 250, cot: 21.9, gplus: 43.4, rg: 55.2, gain: [11.8, 9.4, 14.2] },
        { id: 'single',   name: 'Single arm', n: 250, cot: 23.8, gplus: 46.5, rg: 58.0, gain: [11.5, 9.4, 13.6] }
      ]},
      { id: 'duration', name: 'Clip length', slices: [
        { id: 'd15', name: '≤ 15 s',  n: 619, cot: 25.2, gplus: 48.4, rg: 58.6, gain: [10.2, 8.9, 11.5] },
        { id: 'd40', name: '15–40 s', n: 165, cot: 22.4, gplus: 44.6, rg: 56.9, gain: [12.3, 10.1, 14.5] },
        { id: 'd80', name: '40–80 s', n: 95,  cot: 17.9, gplus: 37.6, rg: 52.3, gain: [14.7, 11.4, 18.0] },
        { id: 'dxx', name: '> 80 s',  n: 35,  cot: 15.1, gplus: 33.0, rg: 49.6, gain: [16.6, 11.8, 21.4] }
      ]},
      { id: 'environment', name: 'Source', slices: [
        { id: 'real', name: 'Real-derived',       n: 760, cot: 23.2, gplus: 45.4, rg: 57.0, gain: [11.6, 10.2, 13.0] },
        { id: 'sim',  name: 'Simulation-derived', n: 154, cot: 25.4, gplus: 49.2, rg: 59.0, gain: [9.8, 6.5, 13.1] }
      ]},
      { id: 'family', name: 'Task family', slices: [
        { id: 't1', name: 'T1 Free-space transport',     n: 567, cot: 24.6, gplus: 47.3, rg: 58.0, gain: [10.7, 9.2, 12.2] },
        { id: 't2', name: 'T2 Constrained contact',      n: 81,  cot: 21.0, gplus: 42.1, rg: 54.2, gain: [12.1, 9.0, 15.2] },
        { id: 't3', name: 'T3 Articulated & activation', n: 155, cot: 23.1, gplus: 45.2, rg: 57.1, gain: [11.9, 9.5, 14.3] },
        { id: 't4', name: 'T4 Coordinated & deformable', n: 111, cot: 20.8, gplus: 41.8, rg: 54.6, gain: [12.8, 10.0, 15.6] }
      ]}
    ],
    allSlice: { id: 'all', name: 'All clips', n: 914, cot: 23.5, gplus: 46.0, rg: 57.3, gain: [11.3, 10.0, 12.5] },

    /* Per-dimension description F1, 180-clip gold subset, Gemini 3.1 Pro. */
    dimensions: [
      { id: 'tp',  name: 'Task Progress',           group: 'Task semantics',            cot: 34.1, gplus: 63.8, rg: 76.4, human: 77.9 },
      { id: 'ic',  name: 'Instruction Consistency', group: 'Task semantics',            cot: 36.9, gplus: 67.1, rg: 77.0, human: 77.2 },
      { id: 'osc', name: 'Object–Scene Consistency', group: 'Entity consistency',       cot: 30.2, gplus: 58.4, rg: 72.0, human: 75.3 },
      { id: 'rbc', name: 'Robot-Body Consistency',  group: 'Entity consistency',        cot: 27.4, gplus: 54.0, rg: 67.3, human: 73.6 },
      { id: 'pp',  name: 'Physical Plausibility',   group: 'Physics & observability',   cot: 20.8, gplus: 42.1, rg: 54.8, human: 70.1 },
      { id: 'vq',  name: 'Visual Quality',          group: 'Physics & observability',   cot: 22.6, gplus: 44.6, rg: 56.3, human: 68.4 }
    ]
  }]
};
