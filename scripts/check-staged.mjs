import {execFileSync} from 'node:child_process';
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
for(const file of files){if((file.startsWith('.env')&&file!=='.env.example')||file.startsWith('.vercel/'))throw new Error(`Private configuration staged: ${file}`);const contents=execFileSync('git',['show',`:${file}`],{encoding:'utf8'});if(/sk-(?:proj-)?[A-Za-z0-9_-]{24,}|gh[pousr]_[A-Za-z0-9]{20,}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{20,}|sb_secret_[A-Za-z0-9_-]{20,}/.test(contents))throw new Error(`Potential credential in ${file}`)}
console.log(`Checked ${files.length} indexed files: no private configuration or credential patterns.`);
