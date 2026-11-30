export const menus = [
  { id: 'investigate', label: 'home', icon: 'house', workspace: 'investigate-view', controls: 'mode-control',
    module: () => import('./investigate.js') },
  { id: 'history', label: 'history', icon: 'clock-counter-clockwise', module: () => import('./history.js') },
  { id: 'integrations', label: 'integrations', icon: 'stack', module: () => import('./integrations.js') },
  { id: 'help', label: 'help', icon: 'question', module: () => import('./help.js') },
];
