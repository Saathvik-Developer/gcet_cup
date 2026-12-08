const isWin = process.platform === 'win32';

module.exports = {
  apps: [
    {
      name: 'gcet-cup-2027',
      script: './node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: process.env.PM2_INSTANCES || (isWin ? 1 : 2),
      exec_mode: isWin ? 'fork' : 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
};
