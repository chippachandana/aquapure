import { existsSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Runs the Vercel functions in ./api during `npm run dev`, so the admin panel
// and phone app can be tested locally without deploying.
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const match = /^\/api\/([a-z]+)$/.exec(url.pathname);
        if (!match || !existsSync(new URL(`./api/${match[1]}.js`, import.meta.url))) return next();
        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString('utf8');
          const type = req.headers['content-type'] || '';
          if (type.includes('json')) req.body = raw ? JSON.parse(raw) : {};
          else if (type.includes('urlencoded')) req.body = Object.fromEntries(new URLSearchParams(raw));
          req.query = Object.fromEntries(url.searchParams);
          res.status = (code) => { res.statusCode = code; return res; };
          res.json = (data) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)); };
          res.send = (data) => res.end(data);
          const module = await server.ssrLoadModule(`/api/${match[1]}.js`);
          await module.default(req, res);
        } catch (error) {
          console.error(error);
          res.statusCode = 400;
          res.end('Bad request');
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Server-only values go to process.env; only VITE_* values reach the browser bundle.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return { plugins: [react(), localApi()], server: { port: 5173 } };
});
