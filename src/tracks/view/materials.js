import * as THREE from 'three';
import {applyPBR} from '../../render/Assets.js';
/**
 * Materiales PBR del M01 (texturas CC0 de Poly Haven; ver
 * public/assets/CREDITS.md). Cada uno arranca con su color plano y recibe
 * los mapas cuando terminan de cargar, así que el mapa funciona aunque
 * falten los binarios. El tinte por vértice multiplica el difuso.
 * `tile` = metros de mundo por repetición de textura (se usa al calcular UV).
 */
const std=(o)=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,side:THREE.DoubleSide,...o});
export const TILE={road:7,coastal:6,gravel:3.5,concrete:3.2,rubber:1.2};
export function createMaterials(){
  const m={};
  m.road=applyPBR(std({color:'#ffffff'}),'asphalt_track',{res:'2k',maxDiff:2048,maxOther:1024,normalScale:0.8});
  m.coastal=applyPBR(std({color:'#ffffff'}),'worn_asphalt',{maxDiff:1024,maxOther:512});
  m.gravel=applyPBR(std({color:'#ffffff'}),'sandy_gravel_02',{maxDiff:1024,maxOther:512});
  m.concrete=applyPBR(std({color:'#ffffff'}),'rough_concrete',{maxDiff:1024,maxOther:512});
  // pintura sobre asfalto: sin textura, con polygonOffset para evitar z-fighting
  m.paint=std({color:'#ffffff',roughness:0.55,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  m.plain=std({color:'#ffffff',roughness:0.8});
  m.metal=std({color:'#ffffff',roughness:0.42,metalness:0.75});
  m.glass=new THREE.MeshStandardMaterial({color:'#9fc6d6',roughness:0.05,metalness:0.0,transparent:true,opacity:0.28,side:THREE.DoubleSide,depthWrite:false});
  m.emissive=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:1.6,vertexColors:true});
  m.tire=applyPBR(new THREE.MeshStandardMaterial({color:'#ffffff',roughness:0.9}),'rubber_tiles',{maxOther:512,useDiffuse:false});
  m.bark=applyPBR(new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1}),'palm_tree_bark',{maxDiff:1024,maxOther:512});
  m.rock=applyPBR(new THREE.MeshStandardMaterial({color:'#d8d0c4',roughness:1}),'cliff_side',{maxDiff:1024,maxOther:512,normalScale:1.4});
  m.boulder=applyPBR(new THREE.MeshStandardMaterial({color:'#d8d0c4',roughness:1}),'rock_face',{maxDiff:1024,maxOther:512});
  return m;
}
