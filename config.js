/**
 * NOCTIS — Site Configuration
 * Tune section heights, frame counts/paths, scroll chapter ranges,
 * dismantle callout coordinates, and lineup model data here.
 */
window.NOCTIS_CONFIG = {
  mobileBreakpoint: 768,

  motion: {
    scrollLerp: 0.15,
    cursorLerp: 0.18,
    maxDpr: 2,
    grainFps: 8,
    grainOpacity: 0.035,
    hoverDebounceMs: 80,
  },

  sections: {
    heroHeight: '600vh',
    dismantleHeight: '350vh',
  },

  frames: {
    hero: {
      count: 599,
      preloadInitial: 40,
      desktopPath: 'assets/frames/hero/',
      mobilePath: 'assets/frames/hero-mobile/',
      prefix: 'frame_',
      pad: 4,
      extension: '.webp',
      aspectRatio: 16 / 9,
    },
    dismantle: {
      count: 200,
      desktopPath: 'assets/frames/dismantle/',
      mobilePath: 'assets/frames/dismantle-mobile/',
      prefix: 'frame_',
      pad: 4,
      extension: '.webp',
      aspectRatio: 16 / 9,
    },
  },

  hero: {
    fadeOutStart: 0.95,
    hud: {
      speedMax: 118,
      speedUnit: 'KM/H',
      distanceMax: 4.2,
      distanceUnit: 'KM',
    },
    // Scroll progress [start, end] for each chapter in Section 1
    chapters: [
      {
        id: 'chapter-1',
        index: '01',
        start: 0.0,
        end: 0.12,
        reducedProgress: 0.0,
      },
      {
        id: 'chapter-2',
        index: '02',
        start: 0.22,
        end: 0.40,
        reducedProgress: 0.35,
      },
      {
        id: 'chapter-3',
        index: '03',
        start: 0.50,
        end: 0.68,
        reducedProgress: 0.65,
      },
      {
        id: 'chapter-4',
        index: '04',
        start: 0.80,
        end: 1.0,
        reducedProgress: 1.0,
      },
    ],
  },

  dismantle: {
    calloutRevealStart: 0.70,
    calloutRevealStep: 0.06,
    reducedProgresses: [0.0, 1.0],
    // Coordinates are percentages of the rendered 16:9 vehicle frame
    callouts: [
      {
        id: 'body',
        label: 'BODY',
        text: 'Carbon composite monocoque',
        dotX: 43,
        dotY: 22,
        labelX: 16,
        labelY: 16,
        align: 'left',
      },
      {
        id: 'drive',
        label: 'DRIVE',
        text: 'Dual axial-flux motors, 680 kW',
        dotX: 27,
        dotY: 59,
        labelX: 6,
        labelY: 46,
        align: 'left',
      },
      {
        id: 'battery',
        label: 'BATTERY',
        text: '110 kWh structural pack',
        dotX: 47,
        dotY: 71,
        labelX: 54,
        labelY: 86,
        align: 'left',
      },
      {
        id: 'light',
        label: 'LIGHT',
        text: 'Single-line LED signature',
        dotX: 84,
        dotY: 55,
        labelX: 74,
        labelY: 26,
        align: 'left',
      },
    ],
  },

  lineup: {
    defaultOpenId: 'gt-e',
    // Until studio side-profile renders are placed in assets/cars/*.webp,
    // the first assembled dismantle frame is used as the family placeholder.
    placeholderImage: 'assets/frames/dismantle/frame_0001.webp',
    models: [
      {
        number: '01',
        id: 'gt-e',
        name: 'GT-E',
        tagline: 'The grand tourer.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/gt-e.webp
        alt: 'NOCTIS GT-E matte graphite electric grand tourer coupe in night studio lighting',
        specs: [
          { label: 'RANGE', value: '640 km' },
          { label: '0–100 KM/H', value: '3.1 s' },
          { label: 'POWER', value: '680 kW' },
        ],
        swatches: [
          { name: 'Matte Graphite', hex: '#2B2E34' },
          { name: 'Obsidian', hex: '#0D0F12' },
          { name: 'Bone', hex: '#EDEAE4' },
          { name: 'Midnight', hex: '#141D2E' },
        ],
      },
      {
        number: '02',
        id: 's',
        name: 'S',
        tagline: 'Four doors, no compromise.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/s.webp
        alt: 'NOCTIS S satin bone white four-door electric sport sedan',
        specs: [
          { label: 'RANGE', value: '600 km' },
          { label: '0–100 KM/H', value: '3.6 s' },
          { label: 'POWER', value: '520 kW' },
        ],
        swatches: [
          { name: 'Satin Bone', hex: '#EDEAE4' },
          { name: 'Graphite', hex: '#2B2E34' },
          { name: 'Slate', hex: '#505660' },
          { name: 'Asphalt', hex: '#121418' },
        ],
      },
      {
        number: '03',
        id: 'x',
        name: 'X',
        tagline: 'Higher, never heavier.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/x.webp
        alt: 'NOCTIS X midnight blue electric performance SUV with coupe roofline',
        specs: [
          { label: 'RANGE', value: '560 km' },
          { label: '0–100 KM/H', value: '4.2 s' },
          { label: 'POWER', value: '480 kW' },
        ],
        swatches: [
          { name: 'Midnight Blue', hex: '#141D2E' },
          { name: 'Graphite', hex: '#2B2E34' },
          { name: 'Fog', hex: '#8A8F98' },
          { name: 'Bone', hex: '#EDEAE4' },
        ],
      },
      {
        number: '04',
        id: 'r',
        name: 'R',
        tagline: 'Built for the track.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/r.webp
        alt: 'NOCTIS R satin black two-seat track coupe with fixed rear wing',
        specs: [
          { label: 'RANGE', value: '420 km' },
          { label: '0–100 KM/H', value: '2.4 s' },
          { label: 'POWER', value: '900 kW' },
        ],
        swatches: [
          { name: 'Satin Black', hex: '#111215' },
          { name: 'Taillight Red', hex: '#E1251B' },
          { name: 'Tungsten', hex: '#43474F' },
          { name: 'Xenon', hex: '#CFE3FF' },
        ],
      },
      {
        number: '05',
        id: 'one',
        name: 'ONE',
        tagline: 'The future, early.',
        image: 'assets/frames/dismantle/frame_0001.webp', // Target: assets/cars/one.webp
        alt: 'NOCTIS ONE liquid silver low-slung concept electric hypercar',
        specs: [
          { label: 'STATUS', value: 'Concept' },
          { label: '0–100 KM/H', value: '—' },
          { label: 'POWER', value: '—' },
        ],
        swatches: [
          { name: 'Liquid Silver', hex: '#A8ADB5' },
          { name: 'Graphite', hex: '#2B2E34' },
          { name: 'Obsidian', hex: '#0D0F12' },
          { name: 'Xenon', hex: '#CFE3FF' },
        ],
      },
    ],
  },
};
