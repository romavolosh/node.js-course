// Обгортка для `node --cpu-prof`: SIGINT/SIGTERM мають вийти з кодом 0,
// інакше V8 не пише .cpuprofile (сигнал обриває процес).
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
await import('./serve.js');
