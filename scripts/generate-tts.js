const fs = require('fs');
const path = require('path');
const https = require('https');

// Ensure you have ELEVENLABS_API_KEY set in your environment
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
    console.error('Error: ELEVENLABS_API_KEY environment variable is not set.');
    process.exit(1);
}

const voiceId = 'o9EYj3cfkfoNL7GJiHVz'; // Provided by user
const outputDir = path.join(__dirname, '../sounds/voice');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// We need to import the EXERCISES array from exercises.js.
// Since it's a browser script, we'll read and evaluate it.
const exercisesContent = fs.readFileSync(path.join(__dirname, '../exercises.js'), 'utf8');
let EXERCISES = [];
eval(exercisesContent.replace('const EXERCISES =', 'EXERCISES ='));

const queue = [];

function addJob(filename, text) {
    queue.push({ filename, text });
}

// 1. Static phrases
addJob('static_paused.mp3', 'Paused.');
addJob('static_reset.mp3', 'Reset. Ready to start.');
addJob('static_voice_enabled.mp3', 'Voice guidance enabled.');
addJob('static_halfway.mp3', 'Halfway there.');
addJob('static_ten_left.mp3', '10 seconds left.');
addJob('static_ten_ready.mp3', '10 seconds. Get ready.');
addJob('static_exercise_complete.mp3', 'Exercise complete. Rest.');
addJob('static_workout_complete.mp3', 'Workout complete. Excellent work, developer. Your body and your code are both in better shape now.');
addJob('static_resuming.mp3', 'Resuming.');
addJob('static_seconds_remaining.mp3', 'seconds remaining.');

// 2. Numbers 1 to 60
for (let i = 1; i <= 60; i++) {
    addJob(`num_${i}.mp3`, i.toString());
}

// 3. Exercise-specific phrases
EXERCISES.forEach(ex => {
    addJob(`ex_start_${ex.number}.mp3`, `Starting DevStretch. Exercise 1: ${ex.name}. ${ex.description}`);
    addJob(`ex_num_${ex.number}.mp3`, `Exercise ${ex.number}: ${ex.name}.`);
    addJob(`ex_next_${ex.number}.mp3`, `Next: ${ex.name}.`);
});

const execute = async () => {
    for (let i = 0; i < queue.length; i++) {
        const job = queue[i];
        const filePath = path.join(outputDir, job.filename);
        
        if (fs.existsSync(filePath)) {
            console.log(`Skipping ${job.filename} (already exists)`);
            continue;
        }

        console.log(`Generating [${i+1}/${queue.length}]: ${job.filename} -> "${job.text}"`);
        
        await new Promise((resolve, reject) => {
            const data = JSON.stringify({
                text: job.text,
                model_id: 'eleven_multilingual_v2',
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75
                }
            });

            const options = {
                hostname: 'api.elevenlabs.io',
                path: `/v1/text-to-speech/${voiceId}`,
                method: 'POST',
                headers: {
                    'Accept': 'audio/mpeg',
                    'Content-Type': 'application/json',
                    'xi-api-key': apiKey,
                    'Content-Length': Buffer.byteLength(data)
                }
            };

            const req = https.request(options, (res) => {
                if (res.statusCode !== 200) {
                    console.error(`Error: API returned status code ${res.statusCode}`);
                    res.on('data', d => console.error(d.toString()));
                    reject(new Error(`API Error ${res.statusCode}`));
                    return;
                }
                const fileStream = fs.createWriteStream(filePath);
                res.pipe(fileStream);
                fileStream.on('finish', () => {
                    fileStream.close();
                    resolve();
                });
            });

            req.on('error', (e) => {
                console.error(`Problem with request: ${e.message}`);
                reject(e);
            });

            req.write(data);
            req.end();
        });

        // Small delay to avoid rate limits
        await new Promise(r => setTimeout(r, 500));
    }
    console.log('All audio files generated successfully.');
};

execute().catch(console.error);
