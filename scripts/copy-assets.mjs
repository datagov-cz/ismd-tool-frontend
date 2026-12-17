import { cpSync } from 'node:fs';

const source = 'node_modules/@gov-design-system-ce';

switch (process.argv[2]) {
  case 'icons':
    for (const group of ['components', 'complex']) {
      cpSync(`${source}/icons/lib/${group}`, 'public/assets/icons/components', {
        recursive: true,
      });
    }
    break;
  case 'fonts':
    cpSync(`${source}/fonts/lib`, 'src/fonts', { recursive: true });
    break;
  default:
    throw new Error('Expected "icons" or "fonts"');
}
