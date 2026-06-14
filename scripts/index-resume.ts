import { buildVectorStore } from '../lib/rag';

async function main() {
  console.log('Starting resume indexing...');
  
  // Ensure the environment variable is present
  if (!process.env.NVIDIA_API_KEY) {
    console.error('ERROR: NVIDIA_API_KEY is not defined in your environment variables.');
    console.error('Please make sure you have it set in your .env.local file or current session.');
    process.exit(1);
  }

  const result = await buildVectorStore();
  if (result.success) {
    console.log(`\n✓ Resume indexed successfully.`);
    console.log(`✓ Stored ${result.chunksIndexed} text chunks.`);
    console.log('Now you can commit the data/ vectors.json and resume.pdf to git.');
  } else {
    console.error(`\n✗ Indexing failed: ${result.error}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
