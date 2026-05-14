// Minimal test to verify script execution
console.log('=== SCRIPT STARTED ===');
console.log('Node version:', process.version);
console.log('Current directory:', process.cwd());

try {
  console.log('Attempting to import Actor...');
  const { Actor } = await import('apify');
  console.log('Actor imported successfully');
  
  console.log('Attempting to import PlaywrightCrawler...');
  const { PlaywrightCrawler } = await import('crawlee');
  console.log('PlaywrightCrawler imported successfully');
  
  console.log('All imports successful, starting Actor.main...');
  
  Actor.main(async () => {
    console.log('Inside Actor.main');
    const input = await Actor.getInput();
    console.log('Input received:', JSON.stringify(input));
    Actor.log.info('Test successful!');
    await Actor.pushData({ test: 'success', input });
  });
  
  console.log('Actor.main called');
} catch (error) {
  console.error('ERROR:', error.message);
  console.error('STACK:', error.stack);
  process.exit(1);
}




