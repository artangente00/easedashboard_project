#!/usr/bin/env node
/**
 * Script to merge multiple JSON arrays in a file into a single array
 * Usage: node fix-json-arrays.js <input-file> <output-file>
 */

const fs = require('fs');
const path = require('path');

const inputFile = process.argv[2];
const outputFile = process.argv[3] || inputFile;

if (!inputFile) {
  console.error('Usage: node fix-json-arrays.js <input-file> [output-file]');
  process.exit(1);
}

try {
  const content = fs.readFileSync(inputFile, 'utf8');
  
  // Split by closing bracket followed by opening bracket (separate arrays)
  const parts = content.split(/\n\s*\]\s*\n\s*\[\s*\n/);
  
  if (parts.length === 1) {
    console.log('✓ File already has a single array');
    process.exit(0);
  }
  
  console.log(`Found ${parts.length} separate arrays, merging...`);
  
  // Extract items from each array part
  const allItems = [];
  
  for (let i = 0; i < parts.length; i++) {
    let part = parts[i];
    
    // Remove leading [ and trailing ] from each part
    part = part.replace(/^\s*\[\s*/, '').replace(/\s*\]\s*$/, '');
    
    // Try to parse as JSON array items
    try {
      // Wrap in array to parse
      const wrapped = '[' + part + ']';
      const parsed = JSON.parse(wrapped);
      allItems.push(...parsed);
    } catch (e) {
      console.error(`Error parsing part ${i + 1}:`, e.message);
      // Fallback: try to extract JSON objects manually
      const objectMatches = part.match(/\{[^}]*\}/g);
      if (objectMatches) {
        objectMatches.forEach(match => {
          try {
            allItems.push(JSON.parse(match));
          } catch (e2) {
            console.warn(`Skipping invalid object in part ${i + 1}`);
          }
        });
      }
    }
  }
  
  // Write merged array
  const merged = JSON.stringify(allItems, null, 2);
  fs.writeFileSync(outputFile, merged, 'utf8');
  
  console.log(`✓ Merged ${allItems.length} items into single array`);
  console.log(`✓ Saved to: ${outputFile}`);
  
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}





