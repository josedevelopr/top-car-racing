export class KeyboardDevice{
  constructor(target=globalThis){this.target=target;this.down=new Set();
    this.onDown=(e)=>{this.down.add(e.code);
      if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();};
    this.onUp=(e)=>this.down.delete(e.code);
    this.onBlur=()=>this.down.clear();}
  attach(){this.target.addEventListener('keydown',this.onDown);
    this.target.addEventListener('keyup',this.onUp);
    this.target.addEventListener('blur',this.onBlur);}
  detach(){this.target.removeEventListener('keydown',this.onDown);
    this.target.removeEventListener('keyup',this.onUp);
    this.target.removeEventListener('blur',this.onBlur);this.down.clear();}
  isDown(...codes){return codes.some((c)=>this.down.has(c));}
}
