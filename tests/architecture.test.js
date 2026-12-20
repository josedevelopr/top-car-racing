import {describe,it,expect} from 'vitest';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
function jsFiles(dir){return readdirSync(dir).flatMap((name)=>{
  const path=join(dir,name);
  return statSync(path).isDirectory()?jsFiles(path)
    :name.endsWith('.js')?[path]:[];});}
const files=jsFiles('src');
const threeAllowed=(p)=>p.startsWith('src/app/')||p.startsWith('src/render/')
  ||p.includes('/view/')||p.startsWith('src/tracks/bake/');
describe('arquitectura',()=>{
  it('three solo donde la arquitectura lo permite',()=>{
    for(const file of files){
      const src=readFileSync(file,'utf8');
      if(/from 'three'/.test(src))expect(threeAllowed(file),file).toBe(true);}});
  it('la simulación no usa Math.random ni relojes',()=>{
    for(const file of files){
      if(threeAllowed(file)||file==='src/core/GameLoop.js')continue;
      const src=readFileSync(file,'utf8');
      expect(src,file).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);}});
  it('los datos no importan lógica',()=>{
    for(const file of files.filter((f)=>f.startsWith('src/data/'))){
      expect(readFileSync(file,'utf8'),file).not.toMatch(/^import/m);}});
});
