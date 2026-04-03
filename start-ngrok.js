const { spawn } = require('child_process');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

function startNgrok() {
  console.log('🚀 Starting ngrok tunnel...');
  
  // Get port from environment or default to 5207 (Vite development server port)
  const port = process.env.PORT || 5207;
  
  // Spawn ngrok process
  const ngrokProcess = spawn('ngrok', ['http', port.toString()], {
    stdio: 'inherit'
  });
  
  ngrokProcess.on('spawn', () => {
    console.log(`✅ ngrok tunnel started for port ${port}`);
    console.log('📌 Use Ctrl+C to stop the ngrok tunnel');
  });
  
  ngrokProcess.on('error', (err) => {
    console.error('❌ Error starting ngrok tunnel:', err.message);
    
    if (err.code === 'ENOENT') {
      console.log('\n⚠️  ngrok CLI not found. Please install ngrok CLI:');
      console.log('   Visit: https://ngrok.com/download');
    }
    
    process.exit(1);
  });
  
  ngrokProcess.on('close', (code) => {
    console.log(`🛑 ngrok tunnel stopped with code ${code}`);
    process.exit(code);
  });
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🔄 Shutting down ngrok tunnel...');
    ngrokProcess.kill('SIGINT');
  });
}

// Run the function
startNgrok();