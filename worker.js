// Воркер Freebuff Sites: всё приложение статическое, отдаём файлы из dist/.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};