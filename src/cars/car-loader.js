// Modular vehicle loader and runtime adapter for custom GLB cars and native Strada cars.
// Follows art/custom_cars/CAR_PIPELINE_CONTRACT.md:
// - Runtime space: +X Right, +Y Up, -Z Forward (nose).
// - Wheel pivots centered at hub; rotation.x = -rollRad, rotation.y = -steer (FL/FR).

import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { asset } from '../asset.js'
import { common } from '../light.js'
import { paint } from '../motor.js'
import { setupArm, moveArm } from '../wishbone.js'

const CUSTOM_VERTEX = /*glsl*/`
varying vec3 vWorld, vNormal;
void main() {
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const CUSTOM_FRAGMENT = /*glsl*/`
uniform vec3 uBaseColor, uEmissiveColor;
uniform float uMetallic, uRoughness, uCoat, uEmissiveStrength, uAlpha, uSurfaceTag;
uniform samplerCube probe;
varying vec3 vWorld, vNormal;

float pow5(float t) { float q = t * t; return q * q * t; }

void main() {
  vec3 P = vWorld;
  vec3 V = safeNorm(cameraPosition - P);
  vec3 N = safeNorm(vNormal);
  if (dot(N, V) < 0.0) N = -N;

  float nv = sat(dot(N, V));
  float nl = max(0.0, dot(N, sun));
  float f = pow5(1.0 - nv);
  float shade = surfaceLight(P, N);

  vec3 H = safeNorm(V + sun);
  float ndh = sat(dot(N, H));

  vec3 R = reflect(-V, N);
  float blur = mix(0.15, 5.2, uRoughness * uRoughness);
  vec3 env = textureCube(probe, R, blur).rgb;
  env = max(vec3(0.0), (env - 0.18) * 1.18 + 0.16);

  vec3 ambient = ambientLight(N, P) * (1.0 - 0.08 * forest);
  vec3 diffuse = uBaseColor * (1.0 - uMetallic * 0.85) * (ambient + keyLight * nl * shade);

  float specPower = mix(240.0, 14.0, uRoughness);
  float specBase = mix(0.04, 0.88, uMetallic) + uCoat * 0.24;
  float fresnel = mix(specBase, 1.0 - uRoughness * 0.65, f);
  vec3 specTint = mix(vec3(1.0), uBaseColor, uMetallic);
  vec3 reflection = env * specTint * fresnel * (1.0 - uRoughness * 0.55);
  vec3 sunSpec = keyLight * shade * specTint * (0.28 + 0.72 * uCoat + 0.45 * uMetallic) * pow(ndh, specPower);

  vec3 color = diffuse * (1.0 - 0.45 * fresnel) + reflection + sunSpec;
  if (uCoat > 0.1) {
    vec3 coatEnv = textureCube(probe, R, 0.12).rgb;
    float coatSpec = pow(ndh, 520.0) * 1.35 * uCoat;
    color += coatEnv * (0.08 + 0.34 * f) * uCoat + keyLight * shade * coatSpec;
  }
  color += uEmissiveColor * uEmissiveStrength;
  color = aerial(color, P);

  if (uAlpha < 0.99) {
    gl_FragColor = vec4(color, uAlpha);
  } else {
    gl_FragColor = vec4(color, uSurfaceTag);
  }
}
`

function toLinearColor(hex) {
  return new T.Color(hex)
}

function materialPbrDefaults(name, sourceMat) {
  const base = sourceMat?.color ? sourceMat.color.clone() : new T.Color(0.5, 0.5, 0.5)
  const metal = Number.isFinite(sourceMat?.metalness) ? sourceMat.metalness : 0.05
  const rough = Number.isFinite(sourceMat?.roughness) ? sourceMat.roughness : 0.4
  const emissive = sourceMat?.emissive ? sourceMat.emissive.clone() : new T.Color(0, 0, 0)
  const emissiveIntensity = Number.isFinite(sourceMat?.emissiveIntensity) ? sourceMat.emissiveIntensity : 0
  const alpha = sourceMat?.transparent ? (sourceMat.opacity ?? 0.85) : 1.0

  let coat = 0.0
  if (name === 'mat_body_primary' || name === 'mat_body_secondary') coat = 0.80
  else if (name === 'mat_body_accent') coat = 0.25
  else if (name === 'mat_glass_dark') coat = 0.90
  else if (name === 'mat_rim') coat = 0.20
  else if (name === 'mat_lamp_front' || name === 'mat_lamp_rear') coat = 0.55

  return { base, metal, rough, coat, emissive, emissiveIntensity, alpha }
}

function buildStradaMaterial(name, sourceMat, sharedUniforms, surfaceTag) {
  const pbr = materialPbrDefaults(name, sourceMat)
  const isGlass = name === 'mat_glass_dark' || pbr.alpha < 0.99
  const uniforms = {
    ...sharedUniforms,
    uBaseColor: { value: pbr.base },
    uEmissiveColor: { value: pbr.emissive },
    uMetallic: { value: pbr.metal },
    uRoughness: { value: pbr.rough },
    uCoat: { value: pbr.coat },
    uEmissiveStrength: { value: pbr.emissiveIntensity },
    uAlpha: { value: isGlass ? Math.min(0.88, pbr.alpha) : 1.0 },
    uSurfaceTag: { value: surfaceTag }
  }
  const mat = new T.ShaderMaterial({
    name,
    uniforms,
    vertexShader: CUSTOM_VERTEX,
    fragmentShader: common + CUSTOM_FRAGMENT,
    transparent: isGlass,
    depthWrite: !isGlass,
    side: isGlass ? T.DoubleSide : T.FrontSide
  })
  return mat
}

function measureModelMetrics(root) {
  if (!root || typeof root.updateMatrixWorld !== 'function' || typeof root.traverse !== 'function') {
    return { boundingBox: null, triangles: 0, vertices: 0 }
  }
  root.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(root)
  const size = new T.Vector3()
  box.getSize(size)
  let triangles = 0
  let vertices = 0
  root.traverse(obj => {
    if (!obj.isMesh || !obj.geometry) return
    const g = obj.geometry
    const pos = g.attributes.position
    if (pos) vertices += pos.count
    triangles += g.index ? g.index.count / 3 : (pos ? pos.count / 3 : 0)
  })
  return {
    boundingBox: {
      min: { x: +box.min.x.toFixed(4), y: +box.min.y.toFixed(4), z: +box.min.z.toFixed(4) },
      max: { x: +box.max.x.toFixed(4), y: +box.max.y.toFixed(4), z: +box.max.z.toFixed(4) },
      width: +size.x.toFixed(4),
      height: +size.y.toFixed(4),
      length: +size.z.toFixed(4)
    },
    triangles: Math.round(triangles),
    vertices
  }
}

export class CustomCarAdapter extends T.Group {
  constructor(config, sceneRoot, sharedUniforms, options = {}) {
    super()
    this.config = config
    this.name = config.name
    this.surfaceTag = options.surfaceTag ?? 0.04
    this.isLite = !!options.lite

    // Material registry keyed by exact contract material slot name
    this.materials = new Map()
    this._convertMaterials(sceneRoot, sharedUniforms)

    // Attach imported GLB root directly (already in Strada Y-up, -Z forward space)
    this.modelRoot = sceneRoot
    this.add(sceneRoot)

    // Resolve contract nodes
    const n = config.nodes
    this.shell = sceneRoot.getObjectByName(n.bodySprung) ?? sceneRoot.getObjectByName(n.chassisBody) ?? sceneRoot
    this.optics = {
      front: sceneRoot.getObjectByName(n.optics.front) ?? null,
      rear: sceneRoot.getObjectByName(n.optics.rear) ?? null
    }
    this.wheelNodes = {
      FL: sceneRoot.getObjectByName(n.wheels.FL),
      FR: sceneRoot.getObjectByName(n.wheels.FR),
      RL: sceneRoot.getObjectByName(n.wheels.RL),
      RR: sceneRoot.getObjectByName(n.wheels.RR)
    }

    // Strada Motor.rims order is strictly [RL, RR, FL, FR]
    this.rims = [
      this.wheelNodes.RL,
      this.wheelNodes.RR,
      this.wheelNodes.FL,
      this.wheelNodes.FR
    ].filter(Boolean)

    const dim = config.dimensions
    for (let i = 0; i < this.rims.length; i++) {
      const wheel = this.rims[i]
      const r = i > 1 ? (dim.frontWheelRadius ?? dim.wheelRadius) : dim.wheelRadius
      wheel.userData.radius = r
      wheel.userData.rideOffset = 0
      wheel.userData.hubShift = 0
      if (this.isLite) wheel.rotation.order = 'YXZ'
      else setupArm(wheel)
    }

    // Compatible Motor.data metadata (used by contact-shadow, cockpit, patina, lamp-field)
    this.data = {
      id: config.shell,
      variant: config.index,
      label: config.name,
      custom: true,
      lite: this.isLite,
      offset: dim.trackWidth * 0.5,
      radius: dim.wheelRadius,
      frontRadius: dim.frontWheelRadius ?? dim.wheelRadius,
      rear: dim.rearAxleZ,
      front: dim.frontAxleZ,
      tail: dim.tail
    }

    // Compatible Motor.params uniforms (read by renderer, patina, cockpit, reflector)
    this.params = {
      ...sharedUniforms,
      paintRGB: { value: toLinearColor(config.livery.presets[0]?.colors.mat_body_primary ?? '#D8C39E') },
      coachFinish: { value: new T.Vector4(0, 0, 0, config.shell) },
      coatState: { value: new T.Vector4(0.85, 0.044, 0.044, 0.174) },
      sillState: { value: new T.Vector3(0.018, 0.018, 0) },
      brake: { value: 0 },
      lamps: { value: 0 },
      reverse: { value: 0 },
      interiorShade: { value: 1 }
    }

    this.activePresetId = config.livery.defaultPreset
    this.setLivery(this.activePresetId)
    this.setLights(false, false)
    this.metrics = measureModelMetrics(sceneRoot)
  }

  _convertMaterials(root, sharedUniforms) {
    const converted = new Map()
    root.traverse(obj => {
      if (!obj.isMesh) return
      const assign = mat => {
        if (!mat) return mat
        const key = mat.name || 'mat_trim_black'
        if (!converted.has(key)) {
          const customMat = buildStradaMaterial(key, mat, sharedUniforms, this.surfaceTag)
          converted.set(key, customMat)
          this.materials.set(key, customMat)
        }
        return converted.get(key)
      }
      if (Array.isArray(obj.material)) obj.material = obj.material.map(assign)
      else obj.material = assign(obj.material)
    })
  }

  setWheelSpin(radians, frontRadians = radians) {
    for (let i = 0; i < this.rims.length; i++) {
      const wheel = this.rims[i]
      wheel.rotation.x = i > 1 ? -frontRadians : -radians
    }
  }

  setSteeringAngle(radians, ride = null) {
    const turn = ride ? Math.tan(radians) : 0
    const rack = turn * this.data.offset / Math.max(0.1, this.data.rear - this.data.front)
    if (this.wheelNodes.FL) {
      this.wheelNodes.FL.rotation.y = ride ? -Math.atan(turn / (1 + rack)) : -radians
    }
    if (this.wheelNodes.FR) {
      this.wheelNodes.FR.rotation.y = ride ? -Math.atan(turn / (1 - rack)) : -radians
    }
  }

  setLivery(presetId) {
    const presets = this.config.livery?.presets ?? []
    const preset = presets.find(p => p.id === presetId) ?? presets[0]
    if (!preset) return null
    this.activePresetId = preset.id
    for (const [slotName, hex] of Object.entries(preset.colors)) {
      const mat = this.materials.get(slotName)
      if (mat?.uniforms?.uBaseColor) {
        mat.uniforms.uBaseColor.value.copy(toLinearColor(hex))
      }
    }
    if (preset.colors.mat_body_primary) {
      this.params.paintRGB.value.copy(toLinearColor(preset.colors.mat_body_primary))
    }
    return preset
  }

  setLights(frontEnabled, rearEnabled) {
    const frontLevel = typeof frontEnabled === 'number' ? frontEnabled : (frontEnabled ? 1 : 0)
    const rearLevel = typeof rearEnabled === 'number' ? rearEnabled : (rearEnabled ? 1 : 0)

    const frontMat = this.materials.get('mat_lamp_front')
    if (frontMat?.uniforms?.uEmissiveStrength) {
      frontMat.uniforms.uEmissiveColor.value.setRGB(1.0, 0.94, 0.78)
      frontMat.uniforms.uEmissiveStrength.value = 0.55 + frontLevel * 2.25
    }

    const rearMat = this.materials.get('mat_lamp_rear')
    if (rearMat?.uniforms?.uEmissiveStrength) {
      rearMat.uniforms.uEmissiveColor.value.setRGB(1.0, 0.08, 0.05)
      rearMat.uniforms.uEmissiveStrength.value = 0.65 + rearLevel * 2.35
    }
  }

  // Strada Motor compatibility interface
  setPaint(tint) {
    // Allow paint swatch override on primary body slot when user selects a custom paint swatch
    if (tint == null) return
    const col = paint(tint)
    this.params.paintRGB.value.copy(col)
    const primary = this.materials.get('mat_body_primary')
    if (primary?.uniforms?.uBaseColor && typeof tint === 'string') {
      primary.uniforms.uBaseColor.value.copy(col)
    }
  }

  setDesign(order) {
    // Map Strada's workshop Livery slot (order[0]) directly to our CarConfig livery presets
    const presets = this.config.livery?.presets ?? []
    const presetIdx = Array.isArray(order) ? (order[0] || 0) % Math.max(1, presets.length) : 0
    if (presets[presetIdx]) this.setLivery(presets[presetIdx].id)
    this.params.coachFinish.value.set(presetIdx, order?.[1] ?? 0, order?.[2] ?? 0, this.config.shell)
  }

  pose(rollRad, steer, pitch, roll, heave, brake, light, reverse = 0, frontRad = rollRad, ride = null) {
    this.setWheelSpin(rollRad, frontRad)
    this.setSteeringAngle(steer, ride)

    for (let i = 0; i < this.rims.length; i++) {
      const wheel = this.rims[i]
      const hub = wheel.userData
      const contact = ride?.wheels[(i + 2) % 4]
      hub.rideOffset = contact?.travel ?? 0
      wheel.position.y = hub.radius + hub.rideOffset + hub.hubShift
      if (hub.arm) moveArm(wheel, pitch, roll, heave, contact)
    }

    this.shell.rotation.set(pitch, 0, roll)
    this.shell.position.y = heave
    this.params.brake.value = brake
    this.params.lamps.value = light
    this.params.reverse.value = reverse ? 1 : 0
    this.setLights(light, brake)
  }

  toMotorAdapter() {
    return this
  }
}

export function measureVehicleMetrics(root) {
  return measureModelMetrics(root)
}

export class NativeCarAdapter {
  constructor(config, motor) {
    this.config = config
    this.motor = motor
    this.metrics = measureModelMetrics(motor)
  }

  setWheelSpin(radians, frontRadians = radians) {
    for (let i = 0; i < this.motor.rims.length; i++) {
      this.motor.rims[i].rotation.x = i > 1 ? -frontRadians : -radians
    }
  }

  setSteeringAngle(radians) {
    for (let i = 2; i < this.motor.rims.length; i++) {
      this.motor.rims[i].rotation.y = -radians
    }
  }

  setLivery(presetId) {
    const idx = Math.max(0, (this.config.livery?.presets ?? []).findIndex(p => p.id === presetId))
    this.motor.setDesign([idx, 0, 0])
  }

  setLights(frontEnabled, rearEnabled) {
    this.motor.params.lamps.value = frontEnabled ? 1 : 0
    this.motor.params.brake.value = rearEnabled ? 1 : 0
  }

  toMotorAdapter() {
    return this.motor
  }
}

export class CarLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader()
    this.cache = new Map()
  }

  async loadGltfTemplate(modelPath) {
    const resolved = asset(modelPath)
    if (!this.cache.has(resolved)) {
      const promise = new Promise((resolve, reject) => {
        this.gltfLoader.load(
          resolved,
          gltf => resolve(gltf.scene),
          undefined,
          err => reject(new Error('Failed to load custom car GLB ' + resolved + ': ' + (err?.message || err)))
        )
      })
      this.cache.set(resolved, promise)
    }
    const template = await this.cache.get(resolved)
    return template.clone(true)
  }

  async load(carConfig, sharedUniforms, options = {}) {
    if (!carConfig) throw new Error('CarLoader.load requires a valid CarConfig')
    if (carConfig.source === 'native') {
      if (options.nativeMotor) return new NativeCarAdapter(carConfig, options.nativeMotor)
      throw new Error('CarLoader.load for native CarConfig requires options.nativeMotor')
    }
    const sceneClone = await this.loadGltfTemplate(carConfig.modelPath)
    const adapter = new CustomCarAdapter(carConfig, sceneClone, sharedUniforms, options)
    return adapter
  }
}

export const carLoader = new CarLoader()
