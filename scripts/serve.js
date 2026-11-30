import { createApp } from '../src/index.js';

const port = Number(process.env.PORT ?? 3000);
const app = createApp();
app.server.listen(port, '127.0.0.1', () => {
  console.log(JSON.stringify({ message: 'listen', port }));
});
