import { startGame } from './app/game';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('The game mount is missing.');
startGame(app);
