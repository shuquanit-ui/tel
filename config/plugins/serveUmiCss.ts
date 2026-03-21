import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export default (api: any) => {
  api.addBeforeMiddlewares(() => {
    if (api.name !== 'dev') {
      return [];
    }

    const cssPath = join(api.cwd, 'public', 'umi.css');
    if (!existsSync(cssPath)) {
      return [];
    }

    return [
      (req: any, res: any, next: () => void) => {
        if (req.path !== '/umi.css') {
          next();
          return;
        }

        res.type('css');
        res.send(readFileSync(cssPath, 'utf8'));
      },
    ];
  });
};
