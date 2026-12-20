export class EventBus{
  constructor(){this.handlers=new Map();}
  on(type,handler){if(!this.handlers.has(type))this.handlers.set(type,new Set());
    this.handlers.get(type).add(handler);return()=>this.off(type,handler);}
  off(type,handler){this.handlers.get(type)?.delete(handler);}
  emit(type,payload){for(const h of this.handlers.get(type)??[])h(payload);}
}
