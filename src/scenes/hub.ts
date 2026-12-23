import { Container } from 'pixi.js';
import type { Scene } from '../engine/app';
export async function makeHub(_o: { id: string; onSwitch: (id: string) => void }): Promise<Scene> { return { name: 'hub', root: new Container(), layout() {}, update() {}, destroy() {} }; }
