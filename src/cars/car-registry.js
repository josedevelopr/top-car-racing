// Modular CarConfig registry aligned with Strada's drive.js, chassis.js,
// engine.js (sonic-power.js), and art/custom_cars/CAR_PIPELINE_CONTRACT.md.

import corsa from './corsa.js'
import falco from './falco.js'
import strale from './strale.js'
import corsaDrift from './corsa-drift.js'
import hotHatch from './hot-hatch.js'

const NATIVE_DIMENSIONS = {
  corsa: {
    length: 4.514,
    width: 1.988,
    height: 1.315,
    wheelbase: 2.540,
    trackWidth: 1.684,
    wheelRadius: 0.352,
    frontWheelRadius: 0.340,
    frontAxleZ: -1.202,
    rearAxleZ: 1.338,
    nose: 2.240,
    tail: 2.274,
    halfWidth: 0.994
  },
  falco: {
    length: 4.665,
    width: 2.080,
    height: 1.246,
    wheelbase: 2.770,
    trackWidth: 1.770,
    wheelRadius: 0.364,
    frontWheelRadius: 0.352,
    frontAxleZ: -1.317,
    rearAxleZ: 1.453,
    nose: 2.305,
    tail: 2.360,
    halfWidth: 1.040
  },
  strale: {
    length: 4.423,
    width: 1.910,
    height: 1.254,
    wheelbase: 2.490,
    trackWidth: 1.646,
    wheelRadius: 0.334,
    frontWheelRadius: 0.322,
    frontAxleZ: -1.177,
    rearAxleZ: 1.313,
    nose: 2.215,
    tail: 2.208,
    halfWidth: 0.955
  }
}

const NATIVE_AUDIO_PROFILES = {
  0: {
    baseBankIndex: 0,
    name: '6S',
    cylinders: 6,
    rpm: 7850,
    pitchScale: 1.0,
    scale: 1.042,
    lag: 10.4,
    turbo: 0.78,
    throat: 712,
    outlet: 316,
    chamber: 186,
    mount: 121,
    flap: 3380,
    teeth: [13, 17, 21, 24, 27, 30, 33],
    glassHz: 916,
    cabinAbsorption: 0.861
  },
  1: {
    baseBankIndex: 1,
    name: 'R',
    cylinders: 10,
    rpm: 8850,
    pitchScale: 1.0,
    scale: 0.707,
    lag: 16.5,
    turbo: 0.0,
    throat: 1058,
    outlet: 493,
    chamber: 217,
    mount: 159,
    flap: 4860,
    teeth: [12, 16, 19, 23, 26, 29, 31],
    glassHz: 1132,
    cabinAbsorption: 0.772
  },
  2: {
    baseBankIndex: 2,
    name: '82',
    cylinders: 6,
    rpm: 7440,
    pitchScale: 1.0,
    scale: 0.967,
    lag: 4.71,
    turbo: 1.17,
    throat: 557,
    outlet: 251,
    chamber: 142,
    mount: 106,
    flap: 2810,
    teeth: [13, 18, 23, 28, 32],
    glassHz: 1240,
    cabinAbsorption: 0.717
  }
}

function handlingFromDef(def) {
  return {
    power: def.info.power,
    weight: def.info.weight,
    speed: def.info.speed,
    grip: def.info.grip,
    edge: def.info.edge,
    shiftTime: def.shiftTime,
    activeWing: !!def.activeWing,
    ...def.chassis
  }
}

function nativeNodes(name) {
  return {
    root: name,
    bodySprung: name,
    chassisBody: name,
    wheels: {
      FL: 'rim_FL',
      FR: 'rim_FR',
      RL: 'rim_RL',
      RR: 'rim_RR'
    },
    optics: {
      front: 'lampglass_front',
      rear: 'lampglass_rear'
    }
  }
}

function buildNativeConfig(def, dimKey, index) {
  const dim = NATIVE_DIMENSIONS[dimKey]
  const baseAudio = NATIVE_AUDIO_PROFILES[def.shell]
  return {
    index,
    id: def.id,
    name: def.info.name,
    year: def.info.year,
    type: def.info.type,
    source: 'native',
    shell: def.shell,
    modelPath: './models/' + def.shell + '.car',
    dimensions: { ...dim },
    nodes: nativeNodes(def.info.name),
    livery: {
      defaultPreset: 'factory',
      presets: [
        {
          id: 'factory',
          name: 'Factory',
          colors: {
            mat_body_primary: '#626a76',
            mat_body_secondary: '#1e2228',
            mat_body_accent: '#ab1e0a'
          }
        }
      ]
    },
    handling: handlingFromDef(def),
    audio: { ...baseAudio }
  }
}

const HOT_HATCH_CONFIG = {
  index: 4,
  id: 'hot_hatch',
  name: 'El Hot Hatch #7',
  year: '1986',
  type: 'Turbocharged inline-4 AWD rally',
  source: 'custom',
  shell: 2,
  modelPath: './models/hot_hatch.glb',
  dimensions: {
    length: 3.995,
    width: 1.875,
    height: 1.455,
    wheelbase: 2.560,
    trackWidth: 1.594,
    wheelRadius: 0.330,
    frontWheelRadius: 0.330,
    frontAxleZ: -1.2775,
    rearAxleZ: 1.2825,
    nose: 1.9975,
    tail: 1.9975,
    halfWidth: 0.9375
  },
  nodes: {
    root: 'veh_01_hothatch',
    bodySprung: 'body_sprung',
    chassisBody: 'chassis_body',
    aeroWing: 'chassis_aero_wing',
    roofScoop: 'chassis_roof_scoop',
    glass: 'chassis_glass',
    lightPod: 'props_lightpod',
    wheels: {
      FL: 'wheel_FL',
      FR: 'wheel_FR',
      RL: 'wheel_RL',
      RR: 'wheel_RR'
    },
    optics: {
      front: 'lamp_front',
      rear: 'lamp_rear'
    }
  },
  livery: {
    defaultPreset: 'sunagakure',
    presets: [
      {
        id: 'sunagakure',
        name: 'Sunagakure #7',
        colors: {
          mat_body_primary: '#D8C39E',
          mat_body_secondary: '#2F5241',
          mat_body_accent: '#C8232C',
          mat_rim: '#F4F4F4'
        }
      },
      {
        id: 'tricolore',
        name: 'Tricolore Rally',
        colors: {
          mat_body_primary: '#F4F4F0',
          mat_body_secondary: '#00916E',
          mat_body_accent: '#D7263D',
          mat_rim: '#F4F4F4'
        }
      },
      {
        id: 'tarmac_night',
        name: 'Tarmac Works',
        colors: {
          mat_body_primary: '#1E3A5F',
          mat_body_secondary: '#D9A726',
          mat_body_accent: '#E03C31',
          mat_rim: '#E8C547'
        }
      }
    ]
  },
  handling: handlingFromDef(hotHatch),
  // Compact Group B/A inline-4 turbo rally voice: higher firing character,
  // punchier turbo flutter, crisper exhaust bark, distinct from 6-cyl / V10 natives.
  audio: {
    baseBankIndex: 2,
    name: 'HH4T',
    cylinders: 4,
    rpm: 7600,
    pitchScale: 1.14,
    scale: 1.06,
    lag: 7.4,
    turbo: 1.48,
    spacing: [1.0, 1.0, 1.0, 1.0],
    gain: [1.14, 0.94, 1.08, 0.96],
    mountArm: [1.04, -0.78, 0.92, -1.12],
    runner: [-0.14, 0.21, -0.09, 0.16],
    throat: 690,
    outlet: 305,
    chamber: 174,
    mount: 132,
    flap: 3150,
    teeth: [14, 18, 22, 26, 30, 34],
    glassHz: 1180,
    cabinAbsorption: 0.74
  }
}

export const CAR_CONFIGS = [
  buildNativeConfig(corsa, 'corsa', 0),
  buildNativeConfig(falco, 'falco', 1),
  buildNativeConfig(strale, 'strale', 2),
  buildNativeConfig(corsaDrift, 'corsa', 3),
  HOT_HATCH_CONFIG
]

export function getCarConfig(idOrIndex) {
  if (typeof idOrIndex === 'number') return CAR_CONFIGS[idOrIndex] ?? null
  return CAR_CONFIGS.find(c => c.id === idOrIndex) ?? null
}

export function getCarIndexById(id) {
  return CAR_CONFIGS.findIndex(c => c.id === id)
}

export function isCustomCar(idOrIndex) {
  return getCarConfig(idOrIndex)?.source === 'custom'
}

export function getLiveryPresets(idOrIndex) {
  return getCarConfig(idOrIndex)?.livery?.presets ?? []
}
