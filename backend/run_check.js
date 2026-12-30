const { execSync } = require('child_process');
const fs = require('fs');

// Run the check script and capture output
const output = execSync('node check_donor_camps.js', {
  encoding: 'utf8',
  cwd: 'C:\\Users\\Aditya\\Desktop\\JeevanDaan\\backend'
});

fs.writeFileSync('output.txt', output);
console.log(output);