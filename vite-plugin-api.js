import { loadEnv } from 'vite';

// Локально відповідає на адреси /api/ тим самим кодом, що й Vercel, тому окремий сервер не потрібен
export default function apiPlugin() {
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      ['GROQ_API_KEY', 'VITE_GROQ_API_KEY', 'OPENROUTER_API_KEY'].forEach((key) => {
        if (env[key]) process.env[key] ??= env[key];
      });

      const local = (name, load) =>
        server.middlewares.use(`/api/${name}`, async (req, res) => {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          try {
            req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
          } catch {
            req.body = {};
          }
          res.status = (code) => Object.assign(res, { statusCode: code });
          res.json = (data) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          };
          const { default: handler } = await load();
          await handler(req, res);
        });
      local('assistant', () => import('./api/assistant.js'));
      local('parse-job', () => import('./api/parse-job.js'));
      local('check-job', () => import('./api/check-job.js'));
      local('jobs', () => import('./api/jobs.js'));
    },
  };
}
