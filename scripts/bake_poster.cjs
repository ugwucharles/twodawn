const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ffmpeg = 'C:\\Users\\chief\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';
const cwd = 'c:\\Users\\chief\\Desktop\\2DAWN\\brag-output';

console.log('Extracting poster frame at 6.2s...');
execSync(`"${ffmpeg}" -y -ss 6.2 -i brag.mp4 -frames:v 1 -q:v 2 brag.jpg`, { cwd, stdio: 'inherit' });

console.log('Baking poster into frame 0...');
execSync(`"${ffmpeg}" -y -i brag.mp4 -i brag.jpg -filter_complex "[0:v][1:v]overlay=0:0:enable='eq(n,0)'[v]" -map "[v]" -map 0:a? -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart brag.poster.mp4`, { cwd, stdio: 'inherit' });

fs.renameSync(path.join(cwd, 'brag.poster.mp4'), path.join(cwd, 'brag.mp4'));
console.log('Successfully extracted poster and baked into frame 0 of brag.mp4!');
