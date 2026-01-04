// Test file to check if basic setup works
console.log('Testing setup...')

// Check if we can import modules
try {
  const fs = require('fs')
  const path = require('path')
  
  // Check if essential files exist
  const files = [
    'package.json',
    'tsconfig.json',
    'next.config.js',
    'tailwind.config.js',
    'app/layout.tsx',
    'app/page.tsx',
    'lib/db.ts',
    'lib/redis.ts',
    'drizzle/schema.ts',
    'drizzle.config.ts',
  ]
  
  console.log('\nChecking essential files:')
  files.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`✓ ${file}`)
    } else {
      console.log(`✗ ${file} - MISSING`)
    }
  })
  
  // Check package.json content
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'))
  console.log('\nPackage.json dependencies:')
  console.log(`- Next.js: ${packageJson.dependencies.next}`)
  console.log(`- React: ${packageJson.dependencies.react}`)
  console.log(`- TypeScript: ${packageJson.dependencies.typescript}`)
  console.log(`- Drizzle ORM: ${packageJson.dependencies['drizzle-orm']}`)
  console.log(`- Redis: ${packageJson.dependencies.redis}`)
  
  console.log('\nSetup check complete!')
  
} catch (error) {
  console.error('Error:', error.message)
}
